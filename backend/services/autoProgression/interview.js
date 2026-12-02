import { findGoogleAvailableSlot } from "./calendar/googleCalendar.js";
import { findAzureAvailableSlot } from "./calendar/azureCalendar.js";
import { createGoogleInterview, createAzureInterview } from "./interview/creator.js";
import { sendNoSlotsNotification, sendInterviewScheduledEmail } from "./interview/notifications.js";

/**
 * Interview Auto-Progression Service
 * Main orchestrator for automated interview scheduling
 */

/**
 * Initialize an interview for a candidate by finding available calendar slots
 * and automatically booking the first available interview block
 * 
 * @param {Object} params - Parameters for interview initialization
 * @param {number|string} params.candidateId - The ID of the candidate (JobUser)
 * @param {Object} params.prisma - Prisma database client instance
 * @param {Object} params.fastify - Fastify instance for API requests
 * @param {number} params.organizationId - Organization ID
 * @param {number} params.jobId - Job ID
 * @param {Object} [params.options={}] - Additional options
 * @returns {Promise<Object>} Interview initialization result
 * @throws {Error} When validation fails or interview initialization fails
 */
export async function initializeInterview({ candidateId, prisma, fastify, organizationId, jobId, options = {} }) {
  try {
    // Validate inputs
    validateInputs(candidateId, organizationId, jobId);

    const numericCandidateId = Number(candidateId);
    const numericJobId = Number(jobId);

    console.log(`[INTERVIEW AUTO-PROGRESSION] Starting for candidate ${numericCandidateId}, job ${numericJobId}`);

    // Fetch candidate, job, and interviewer details
    const { candidate, job, interviewerId, organizationName, organizationTimezone } = 
      await fetchInterviewContext(prisma, numericCandidateId, numericJobId, candidateId, jobId);

    console.log(`[INTERVIEW AUTO-PROGRESSION] Checking calendar for interviewer ${interviewerId}`);

    // Check which calendar provider is connected
    const oauthAccount = await getCalendarConnection(prisma, interviewerId);

    console.log(`[INTERVIEW AUTO-PROGRESSION] Found ${oauthAccount.provider} calendar connection`);

    // Get interview settings
    const { interviewDuration, interviewType } = await getInterviewSettings(prisma, numericJobId);

    // Find available interview slots
    const { availableSlot, calendarEvents } = await findAvailableSlot(
      prisma,
      oauthAccount,
      interviewerId,
      interviewDuration
    );

    if (!availableSlot) {
      return await handleNoSlotsAvailable(prisma, fastify, {
        candidate,
        job,
        organizationName,
        interviewerId,
        numericCandidateId,
        numericJobId
      });
    }

    console.log(`[INTERVIEW AUTO-PROGRESSION] Found available slot: ${availableSlot.start} - ${availableSlot.end}`);

    // Create interview with atomic transaction
    const interviewResult = await createInterviewWithTransaction(prisma, oauthAccount, {
      candidate,
      job,
      availableSlot,
      interviewerId,
      organizationName,
      organizationTimezone,
      interviewDuration,
      interviewType
    });

    console.log(`[INTERVIEW AUTO-PROGRESSION] Interview created successfully: ${interviewResult.candidateInterviewId}`);

    // Send confirmation email to the candidate (fire-and-forget, failures are logged not thrown)
    try {
      const interviewer = await prisma.user.findUnique({
        where: { id: interviewerId },
        select: { email: true, firstName: true, lastName: true }
      });
      if (interviewer) {
        await sendInterviewScheduledEmail(fastify, {
          candidate,
          interviewer,
          job,
          scheduledDateTime: availableSlot.start,
          meetLink: interviewResult.meetLink,
          organizationName,
          duration: interviewDuration
        });
      }
    } catch (emailError) {
      console.error('[INTERVIEW AUTO-PROGRESSION] Failed to send confirmation email:', emailError);
      // Non-blocking — interview was already created
    }

    return {
      success: true,
      message: 'Interview scheduled successfully',
      candidateId: numericCandidateId,
      jobId: numericJobId,
      interviewId: interviewResult.candidateInterviewId,
      attemptId: interviewResult.attemptId,
      scheduledDateTime: availableSlot.start,
      duration: interviewDuration,
      meetLink: interviewResult.meetLink,
      provider: oauthAccount.provider,
      eventId: availableSlot.eventId
    };

  } catch (error) {
    return handleInterviewError(error);
  }
}

/**
 * Validate input parameters
 */
function validateInputs(candidateId, organizationId, jobId) {
  if (!candidateId || isNaN(Number(candidateId))) {
    const error = new Error('Invalid candidate ID provided');
    error.statusCode = 400;
    throw error;
  }

  if (!organizationId) {
    const error = new Error('Organization ID is required');
    error.statusCode = 400;
    throw error;
  }

  if (!jobId) {
    const error = new Error('Job ID is required');
    error.statusCode = 400;
    throw error;
  }
}

/**
 * Fetch candidate, job, and context details
 */
async function fetchInterviewContext(prisma, numericCandidateId, numericJobId, candidateId, jobId) {
  const [candidate, job] = await Promise.all([
    prisma.jobUser.findFirst({
      where: {
        id: numericCandidateId,
        jobId: numericJobId
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        jobId: true
      }
    }),
    prisma.jobs.findUnique({
      where: { id: numericJobId, deletedAt: null },
      select: {
        id: true,
        title: true,
        createdBy: true,
        organizationId: true,
        organization: {
          select: {
            name: true,
            timezone: true
          }
        }
      }
    })
  ]);

  if (!candidate) {
    const error = new Error(`Candidate not found: ${candidateId}`);
    error.statusCode = 404;
    throw error;
  }

  if (!job) {
    const error = new Error(`Job not found: ${jobId}`);
    error.statusCode = 404;
    throw error;
  }

  return {
    candidate,
    job,
    interviewerId: job.createdBy,
    organizationName: job.organization?.name || 'Organization',
    organizationTimezone: job.organization?.timezone || 'UTC'
  };
}

/**
 * Get calendar connection for interviewer
 */
async function getCalendarConnection(prisma, interviewerId) {
  const oauthAccount = await prisma.oauthAccount.findFirst({
    where: {
      userId: interviewerId,
      provider: { in: ['google', 'azure'] }
    },
    select: {
      id: true,
      provider: true,
      accessToken: true,
      refreshToken: true,
      tokenExpiresAt: true
    }
  });

  if (!oauthAccount) {
    const error = new Error(`No calendar connected for interviewer. Please connect Google or Microsoft calendar.`);
    error.statusCode = 404;
    error.noCalendar = true;
    throw error;
  }

  return oauthAccount;
}

/**
 * Get interview settings from job configuration
 */
async function getInterviewSettings(prisma, jobId) {
  let interviewDuration = 30; // Default 30 minutes
  let interviewType = 'technical'; // Default type
  
  const jobSettings = await prisma.jobSettings.findFirst({
    where: {
      jobId: jobId,
      settingType: 'INTERVIEW'
    },
    select: {
      metadata: true
    }
  });

  if (jobSettings?.metadata) {
    interviewDuration = jobSettings.metadata.duration || 30;
    interviewType = jobSettings.metadata.interviewType || 'technical';
  }

  return { interviewDuration, interviewType };
}

/**
 * Find available slot based on calendar provider
 */
async function findAvailableSlot(prisma, oauthAccount, interviewerId, duration) {
  if (oauthAccount.provider === 'google') {
    return await findGoogleAvailableSlot(prisma, oauthAccount, interviewerId, duration);
  } else if (oauthAccount.provider === 'azure') {
    return await findAzureAvailableSlot(prisma, oauthAccount, interviewerId, duration);
  }
  
  const error = new Error(`Unsupported calendar provider: ${oauthAccount.provider}. Only 'google' and 'azure' are supported.`);
  error.statusCode = 400;
  throw error;
}

/**
 * Handle no available slots scenario
 */
async function handleNoSlotsAvailable(prisma, fastify, { candidate, job, organizationName, interviewerId, numericCandidateId, numericJobId }) {
  console.log(`[INTERVIEW AUTO-PROGRESSION] No available slots found`);
  
  await sendNoSlotsNotification(fastify, {
    prisma,
    candidate,
    job,
    organizationName,
    interviewerId
  });

  return {
    success: false,
    message: 'No available interview slots found. Notification sent to recruiter.',
    candidateId: numericCandidateId,
    jobId: numericJobId,
    availableSlots: 0,
    action: 'NOTIFICATION_SENT'
  };
}

/**
 * Create interview with transaction to prevent double booking
 */
async function createInterviewWithTransaction(prisma, oauthAccount, params) {
  const { availableSlot } = params;

  return await prisma.$transaction(async (tx) => {
    // Double-check slot is still available (for concurrent requests)
    const existingInterview = await tx.candidateInterview.findFirst({
      where: {
        eventId: availableSlot.eventId,
        status: { in: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED'] }
      }
    });

    if (existingInterview) {
      console.log(`[INTERVIEW AUTO-PROGRESSION] Slot already booked`);
      throw new Error('SLOT_ALREADY_BOOKED');
    }

    // Create the interview based on provider
    if (oauthAccount.provider === 'google') {
      return await createGoogleInterview(tx, oauthAccount, params);
    } else {
      return await createAzureInterview(tx, oauthAccount, params);
    }
  }, {
    timeout: 30000, // 30 second timeout
    isolationLevel: 'Serializable' // Prevent concurrent slot booking
  });
}

/**
 * Handle interview initialization errors
 */
function handleInterviewError(error) {
  console.error('[INTERVIEW AUTO-PROGRESSION] Error:', error);

  // Handle slot already booked - return failure so orchestrator can record it
  if (error.message === 'SLOT_ALREADY_BOOKED') {
    return {
      success: false,
      message: 'Selected interview slot was already booked. Please retry or add more interview blocks.',
      error: error.message
    };
  }

  // Handle no calendar error
  if (error.noCalendar) {
    return {
      success: false,
      message: error.message,
      error: error.message
    };
  }

  // Return generic failure for all other errors
  return {
    success: false,
    message: `Failed to initialize interview: ${error.message}`,
    error: error.message
  };
}
