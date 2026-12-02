/**
 * Call Initiation Service
 * Handles the logic for initializing outbound calls to candidates
 * Used by both manual API calls and automated rescheduled calls
 */

import { addDelayedCallInitiationJob, cancelCallInitiationJob } from '../../scripts/bullQueueService.js';
import { getJobScreeningQuestionsText } from '../screening/jobScreeningQuestions.js';

/**
 * Partial unique index one_open_analysis_per_candidate_type allows only one
 * PENDING/PROCESSING AnalysisQueue row per (candidateId, type). Call init
 * must release that slot before inserting a new SCREENING_ANALYSIS row.
 */
export async function releaseOpenScreeningAnalysisSlot(prisma, candidateId, reason) {
  const existing = await prisma.analysisQueue.findFirst({
    where: {
      candidateId: Number(candidateId),
      type: 'SCREENING_ANALYSIS',
      status: { in: ['PENDING', 'PROCESSING'] }
    },
    select: { id: true, bullJobId: true, attemptId: true }
  });

  if (!existing) {
    return;
  }

  // bullJobId points at a call-initiation job only while the call is still waiting to be placed;
  // after the webhook it holds a screening-analysis job id from a different queue, and cancelling
  // that id in the call queue could hit an unrelated candidate's call.
  const attemptStillScheduled = existing.attemptId
    ? (await prisma.levelAttempt.findUnique({ where: { id: existing.attemptId }, select: { status: true } }))?.status === 'SCHEDULED'
    : false;

  if (existing.bullJobId && attemptStillScheduled) {
    try {
      await cancelCallInitiationJob(existing.bullJobId, prisma, reason);
    } catch (err) {
      console.warn(`[CALL INITIATION] Failed to cancel BullMQ job ${existing.bullJobId}:`, err.message);
    }
  }

  await prisma.analysisQueue.updateMany({
    where: { id: existing.id, status: { in: ['PENDING', 'PROCESSING'] } },
    data: {
      status: 'FAILED',
      error: reason,
      completedAt: new Date()
    }
  });

  if (existing.attemptId) {
    await prisma.levelAttempt.updateMany({
      where: { id: existing.attemptId, status: 'SCHEDULED' },
      data: {
        status: 'CANCELED',
        completedAt: new Date(),
        summaryFeedback: reason
      }
    });
  }

  console.log(`[CALL INITIATION] Released open SCREENING_ANALYSIS ${existing.id} for candidate ${candidateId}`);
}

const ELEVENLABS_TIMEOUT_MS = 30_000;
const CALL_WAITING_TIME = parseInt(process.env.CALLWAITINGTIME || '30', 10); // Default 30 seconds if not set

/**
 * Validates phone number format with basic pattern check
 * @param {string} phoneNumber - The phone number to validate
 * @returns {object} Validation result with isValid and error message
 */
function validatePhoneNumber(phoneNumber) {
  if (!phoneNumber || typeof phoneNumber !== 'string') {
    return { isValid: false, error: 'Phone number is required and must be a string' };
  }

  // Basic pattern: optional + followed by 8-20 digits, spaces, or hyphens
  if (!/^\+?[\d\s-]{8,20}$/.test(phoneNumber)) {
    return { 
      isValid: false, 
      error: 'Phone number must be 8-20 characters long and contain only digits, spaces, hyphens, or start with +' 
    };
  }

  // Strip spaces/hyphens so the provider gets a clean +digits / digits string.
  return { isValid: true, formattedPhone: phoneNumber.replace(/[\s-]/g, '') };
}

/**
 * Initialize a call for a given attempt
 * @param {number} attemptId - The attempt ID to initialize call for
 * @param {object} prisma - Prisma client instance
 * @param {object} options - Optional configuration
 * @returns {object} Call initialization result
 */
export async function initializeCallForAttempt(attemptId, prisma, options = {}) {
  // Set once we know the failure is retryable and BullMQ will run this again.
  let willRetry = false;
  try {
    console.log(`[CALL INITIATION] Starting call initialization for attemptId: ${attemptId}`);

    const numericAttemptId = Number(attemptId);
    if (!numericAttemptId || numericAttemptId <= 0) {
      throw new Error(`Invalid attemptId: ${attemptId}. Must be a positive number.`);
    }

    // Fetch attempt with all related data in a single query
    const attempt = await prisma.levelAttempt.findUnique({
      where: { id: numericAttemptId },
      select: {
        id: true,
        status: true,
        stageProgress: {
              select: {
                id: true,
                candidateProgress: {
                  select: {
                    jobUser: {
                      select: {
                        id: true,
                        firstName: true,
                        phone: true,
                        jobId: true,
                        job: {
                          select: {
                            id: true,
                            title: true,
                            description: true,
                            location: true,
                            salaryMax: true,
                            salaryMin: true,
                            type: true,
                            skills: true,
                            maxEducation: true,
                            organizationId: true,
                            createdBy: true,
                            organization: {
                              select: { 
                                id: true,
                                name: true,
                                countryCode: true 
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
      }
    });

    if (!attempt) {
      throw new Error(`Attempt with ID ${attemptId} not found`);
    }

    // Guard: Do not proceed if the attempt was cancelled (e.g. user cancelled during the 30s delay)
    if (attempt.status === 'CANCELED' || attempt.status === 'CANCELLED') {
      console.log(`[CALL INITIATION] Attempt ${attemptId} is cancelled, aborting call initiation`);
      return {
        success: false,
        skipped: true,
        reason: 'Attempt was cancelled before call initiation',
        attemptId
      };
    }

    // Guard: Only proceed if attempt is in SCHEDULED status (expected state after the delay)
    if (attempt.status !== 'SCHEDULED' && attempt.status !== 'IN_PROGRESS') {
      console.warn(`[CALL INITIATION] Attempt ${attemptId} is in unexpected status '${attempt.status}', aborting call initiation`);
      return {
        success: false,
        skipped: true,
        reason: `Unexpected attempt status: ${attempt.status}`,
        attemptId
      };
    }

    if (!attempt.stageProgress?.id) {
      throw new Error(`Stage progress not found for attemptId: ${attemptId}`);
    }

    const candidateDetails = attempt.stageProgress.candidateProgress.jobUser;
    
    if (!candidateDetails) {
      throw new Error(`Candidate details not found for attemptId: ${attemptId}`);
    }

    if (!candidateDetails.phone) {
      throw new Error(`Candidate phone number not found for attemptId: ${attemptId}`);
    }

    // Get organization's country code
    const organizationCountryCode = candidateDetails.job?.organization?.countryCode || 'US';
    console.log(`[CALL INITIATION] Organization country code: ${organizationCountryCode}`);

    // Validate phone number format
    const { isValid, error: validationError, formattedPhone } = validatePhoneNumber(candidateDetails.phone);
    if (!isValid) {
      console.error(`[CALL INITIATION] Invalid phone number for attemptId ${attemptId}: ${validationError}`);
      
      // Update attempt with validation error
      await prisma.levelAttempt.update({
        where: { id: numericAttemptId },
        data: {
          status: 'FAILED',
          completedAt: new Date(),
          summaryFeedback: `Phone validation failed: ${validationError}`,
          feedbackNotes: validationError
        }
      }).catch(err => console.error(`[CALL INITIATION] Failed to update attempt:`, err));
      
      throw new Error(`Invalid phone number for candidate (attemptId: ${attemptId}): ${validationError}`);
    }

    console.log(`[CALL INITIATION] Phone validated: ${candidateDetails.phone}`);

    // Fetch agent configuration from AgentPhoneMapping table based on country code
    const agentMapping = await prisma.agentPhoneMapping.findFirst({
      where: { countryCode: organizationCountryCode, isActive: true },
      orderBy: { priority: 'asc' }
    });

    const agent_id = agentMapping?.agentId || process.env.ELEVENLABS_AGENT_ID;
    const agent_phone_number_id = agentMapping?.phoneNoId || process.env.ELEVENLABS_PHONE_NUMBER_ID;
    if (!agent_id || !agent_phone_number_id) {
      throw new Error(`No ElevenLabs agent configured for country ${organizationCountryCode} (add an AgentPhoneMapping or set ELEVENLABS_AGENT_ID / ELEVENLABS_PHONE_NUMBER_ID)`);
    }

    console.log(`[CALL INITIATION] Using agent for ${organizationCountryCode}: ${agent_id}${!agentMapping ? ' (fallback)' : ''}`);

    // Optimized: Use transaction for atomic updates and batch operations
    const startTime = new Date();
    const feedbackMessage = `Call initialization started at ${startTime.toISOString()}`;
    
    // Interactive transaction: Prisma 7 + driver adapters mix models when
    // $transaction([...]) batches LevelAttempt and StageProgress together.
    await prisma.$transaction(async (tx) => {
      await tx.levelAttempt.update({
        where: { id: numericAttemptId },
        data: {
          status: 'IN_PROGRESS',
          startedAt: startTime,
          summaryFeedback: feedbackMessage
        }
      });
      await tx.stageProgress.update({
        where: { id: attempt.stageProgress.id },
        data: {
          status: 'IN_PROGRESS',
          startedAt: startTime
        }
      });
    });

    console.log(`[CALL INITIATION] Updated attempt ${attemptId} and stage ${attempt.stageProgress.id} status to IN_PROGRESS`);

    // Prepare ElevenLabs API payload
    const job = candidateDetails.job;
    const organization = job?.organization;

    // Normalize skills: handles both Array and { skills: Array } shapes (JSONB field)
    const rawSkills = job?.skills;
    const skillsArray = Array.isArray(rawSkills)
      ? rawSkills
      : Array.isArray(rawSkills?.skills)
        ? rawSkills.skills
        : [];
    const orgName = organization?.name || 'Unknown Organization';
    const candidateName = candidateDetails.firstName || 'Candidate';

    // Job-specific screening questions the recruiter linked to this job. The
    // agent only receives the job via {{job_info}}, so they ride along in there.
    const screeningQuestionsText = await getJobScreeningQuestionsText(
      prisma,
      job?.id || candidateDetails.jobId
    ).catch((err) => {
      console.error(`[CALL INITIATION] Failed to load screening questions:`, err);
      return '';
    });
    const jobInfo = screeningQuestionsText
      ? `${job?.description || ''}\n\nREQUIRED SCREENING QUESTIONS — ask each of these during the call, in your own words, one at a time:\n${screeningQuestionsText}`
      : (job?.description || '');

    const elevenLabsPayload = {
      agent_id,
      agent_phone_number_id,
      to_number: formattedPhone,
      conversation_initiation_client_data: {
        dynamic_variables: {
          name: orgName,
          organization_name: orgName,
          candidate: candidateName,
          candidate_name: candidateName,
          attemptId,
          candidateId: candidateDetails.id,
          jobId: job?.id || candidateDetails.jobId,
          organizationId: organization?.id,
          job_info: jobInfo,
          job_title: job?.title || 'Job Title',
          job_location: job?.location || 'Job Location',
          job_salary_min: job?.salaryMin || 0,
          job_salary_max: job?.salaryMax || 0,
          job_type: job?.type || 'Full-time',
          job_skills: skillsArray.length > 0 ? skillsArray.join(', ') : 'No skills specified'
        }
      }
    };

    console.log(`[CALL INITIATION] Making ElevenLabs API call for candidate ${candidateDetails.id}`);

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      throw new Error('ELEVENLABS_API_KEY is not configured');
    }

    // Make request to ElevenLabs Twilio outbound call API
    let elevenLabsResponse;
    try {
      elevenLabsResponse = await fetch('https://api.elevenlabs.io/v1/convai/twilio/outbound-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': apiKey
        },
        body: JSON.stringify(elevenLabsPayload),
        signal: AbortSignal.timeout(ELEVENLABS_TIMEOUT_MS)
      });
    } catch (fetchError) {
      // A timeout may still have placed the call, so it is NOT retried (a retry could ring the
      // candidate twice); a late webhook can still complete the attempt. Connection errors
      // (request never reached ElevenLabs) are safe to retry.
      const timedOut = fetchError?.name === 'TimeoutError' || fetchError?.name === 'AbortError';
      willRetry = !timedOut && !options.isFinalAttempt;
      throw new Error(timedOut
        ? `Call service failed: ElevenLabs request timed out after ${ELEVENLABS_TIMEOUT_MS / 1000}s`
        : `Call service failed: could not reach ElevenLabs (${fetchError?.message})`);
    }

    // Error bodies are not always JSON (e.g. an HTML 502 from a proxy).
    const rawResponse = await elevenLabsResponse.text();
    let elevenLabsData = {};
    try {
      elevenLabsData = rawResponse ? JSON.parse(rawResponse) : {};
    } catch {
      elevenLabsData = { message: rawResponse.slice(0, 200) };
    }

    if (!elevenLabsResponse.ok || !elevenLabsData.success) {
      console.error(`[CALL INITIATION] ElevenLabs API error for attemptId ${attemptId}:`, elevenLabsResponse.status, elevenLabsData);
      // 429 / 5xx are transient — keep the attempt SCHEDULED and let BullMQ retry.
      const transient = elevenLabsResponse.status === 429 || elevenLabsResponse.status >= 500;
      willRetry = transient && !options.isFinalAttempt;
      const detail = typeof elevenLabsData.message === 'string'
        ? elevenLabsData.message
        : (elevenLabsData.detail?.message || elevenLabsData.detail?.status || `HTTP ${elevenLabsResponse.status}`);
      throw new Error(`Call service failed: ${detail}`);
    }

    console.log(`[CALL INITIATION] Successfully initialized call for attemptId ${attemptId}`);

    // Update attempt with successful call initiation feedback and save ElevenLabs response
    await prisma.levelAttempt.update({
      where: { id: Number(attemptId) },
      data: {
        summaryFeedback: `Call successfully initiated. Call ID: ${elevenLabsData.conversation_id || 'N/A'}`,
        metaData: {
            success: elevenLabsData.success,
            message: elevenLabsData.message,
            conversation_id: elevenLabsData.conversation_id,
            callSid: elevenLabsData.callSid,
        
          callInitiatedAt: new Date().toISOString()
        }
      }
    });

    return {
      success: true,
      elevenLabs: elevenLabsData,
      call: {
        status: 'initializing',
      },
      attemptId: attemptId,
      candidateId: candidateDetails.id,
      jobId: candidateDetails.job?.id || candidateDetails.jobId
    };

  } catch (error) {
    console.error(`[CALL INITIATION] Error initializing call for attemptId ${attemptId}:`, error);
    
    if (willRetry) {
      // Put the attempt back so the BullMQ retry (which only runs SCHEDULED attempts) can proceed.
      await prisma.levelAttempt.update({
        where: { id: Number(attemptId) },
        data: {
          status: 'SCHEDULED',
          summaryFeedback: `Call service temporarily unavailable, retrying (${error.message})`
        }
      }).catch(err => console.error(`[CALL INITIATION] Failed to reset attempt for retry:`, err));
      throw error;
    }

    const failureTime = new Date();
    // Update attempt status to FAILED if initialization fails
    await prisma.levelAttempt.update({
      where: { id: Number(attemptId) },
      data: {
        status: 'FAILED',
        completedAt: failureTime,
        feedbackNotes: `Call initialization failed: ${error.message}`,
        summaryFeedback: `Call initialization failed at ${failureTime.toISOString()} - ${error.message}`
      }
    }).catch(err => console.error(`[CALL INITIATION] Failed to update attempt status:`, err));

    throw error;
  }
}

/**
 * Initialize call for candidate (used by manual API)
 * @param {number} candidateId - The candidate ID
 * @param {object} prisma - Prisma client instance
 * @returns {object} Call initialization result with new attempt
 */
/**
 * Initialize a call for a candidate with scheduled delay
 * @param {number} candidateId - The candidate ID to initialize call for
 * @param {object} prisma - Prisma client instance
 * @param {object} options - Optional configuration
 * @returns {object} Call initialization result
 */
export async function initializeCallForCandidate(candidateId, prisma, options = {}) {
  try {
    console.log(`[CALL INITIATION] Starting call initialization for candidateId: ${candidateId} with ${CALL_WAITING_TIME}s delay`);

    // Optimized: Use select to fetch only required fields and reduce nesting
    const candidateDetails = await prisma.jobUser.findUnique({
      where: { id: Number(candidateId) },
      select: {
        id: true,
        firstName: true,
        phone: true,
        jobId: true,
        candidateProgress: {
          select: {
            stageProgressItems: {
              where: { stageType: 'SCREENING', status: 'IN_PROGRESS' },
              select: {
                id: true,
                status: true
              },
              take: 1
            }
          }
        },
        job: {
          select: {
            id: true,
            title: true,
            description: true,
            location: true,
            salaryMax: true,
            salaryMin: true,
            type: true,
            skills: true,
            maxEducation: true,
            organizationId: true,
            createdBy: true,
            organization: {
              select: { 
                id: true,
                name: true,
                countryCode: true
              }
            }
          }
        }
      }
    });

    if (!candidateDetails) {
      throw new Error(`Candidate not found: ${candidateId}`);
    }

    if (!candidateDetails.phone) {
      throw new Error(`Candidate phone number not found: ${candidateId}`);
    }

    // Validate phone number format
    const { isValid, error: validationError } = validatePhoneNumber(candidateDetails.phone);
    if (!isValid) {
      throw new Error(`Invalid phone number for candidate ${candidateId}: ${validationError}`);
    }

    const inProcessStage = candidateDetails.candidateProgress?.stageProgressItems?.[0];
    if (!inProcessStage) {
      throw new Error(`No in-process screening stage found for candidate: ${candidateId}`);
    }

    const organizationId = candidateDetails.job?.organization?.id;
    if (!organizationId) {
      throw new Error(`Organization not found for candidate: ${candidateId}`);
    }

    await releaseOpenScreeningAnalysisSlot(
      prisma,
      candidateId,
      'Replaced by a new screening call initialization'
    );

    const now = new Date();
    const delay = CALL_WAITING_TIME * 1000;
    const scheduledTime = new Date(now.getTime() + delay);
    
    // Pre-fetch createdBy user before transaction to avoid nested queries
    let createdByUserId = candidateDetails.job.createdBy;
    
    if (!createdByUserId) {
      // Fallback: Find first user in the organization (preferably admin)
      const orgUser = await prisma.users.findFirst({
        where: { organizationId: organizationId },
        orderBy: [
          { role: 'desc' }, // ADMIN comes before MEMBER alphabetically
          { id: 'asc' }
        ],
        select: { id: true, role: true }
      });
      
      if (!orgUser) {
        throw new Error(`No user found for organization ${organizationId}. Cannot track screening call.`);
      }
      
      createdByUserId = orgUser.id;
      console.log(`[CALL INITIATION] Using org user ${createdByUserId} (${orgUser.role}) as createdBy (job has no creator)`);
    }
    
    // Use transaction to ensure atomicity - create attempt first
    const { id: attemptId } = await prisma.levelAttempt.create({
      data: {
        stageProgressId: inProcessStage.id,
        status: 'SCHEDULED',
        scheduledAt: scheduledTime,
        summaryFeedback: `Call scheduled for ${scheduledTime.toISOString()} (waiting ${CALL_WAITING_TIME}s)`,
        rawData: {
          schedulingReason: 'WAITING_TIME_DELAY',
          waitingTimeSeconds: CALL_WAITING_TIME,
          requestTime: now.toISOString(),
          scheduledFor: scheduledTime.toISOString()
        }
      }
    });

    // Add job to BullMQ queue (outside transaction to avoid timeout)
    let queueJob;
    try {
      queueJob = await addDelayedCallInitiationJob(
        {
          attemptId,
          candidateId,
          jobId: candidateDetails.job.id,
          organizationId,
          scheduledFor: scheduledTime.toISOString(),
          schedulingReason: 'WAITING_TIME_DELAY'
        },
        delay
      );

      console.log(`[CALL INITIATION] Queue job ${queueJob.id} created for attemptId ${attemptId}`);

      // Create AnalysisQueue entry to track the scheduled call
      await prisma.analysisQueue.create({
        data: {
          type: 'SCREENING_ANALYSIS',
          status: 'PENDING',
          priority: 1,
          bullJobId: queueJob.id,
          startedAt: null,
          completedAt: null,
          organization: {
            connect: { id: organizationId }
          },
          creator: {
            connect: { id: createdByUserId }
          },
          candidate: {
            connect: { id: candidateId }
          },
          job: {
            connect: { id: candidateDetails.job.id }
          },
          attempt: {
            connect: { id: attemptId }
          }
        }
      });

      console.log(`[CALL INITIATION] AnalysisQueue entry created for attemptId ${attemptId} with bullJobId ${queueJob.id}`);
    } catch (scheduleError) {
      // Don't leave a SCHEDULED attempt behind that nothing will ever run.
      if (queueJob?.id) {
        await cancelCallInitiationJob(queueJob.id, prisma, 'Scheduling failed').catch(() => {});
      }
      await prisma.levelAttempt.update({
        where: { id: attemptId },
        data: {
          status: 'FAILED',
          completedAt: new Date(),
          summaryFeedback: `Call could not be scheduled: ${scheduleError.message}`
        }
      }).catch((err) => console.error('[CALL INITIATION] Failed to mark unscheduled attempt FAILED:', err));
      // Two simultaneous requests: the one_open_analysis_per_candidate_type unique index lets only one win.
      if (scheduleError?.code === 'P2002') {
        throw new Error('A screening call is already being scheduled for this candidate');
      }
      throw scheduleError;
    }

    const scheduledForISO = scheduledTime.toISOString();
    
    return {
      success: true,
      elevenLabs: null,
      call: { 
        status: 'scheduled', 
        scheduledFor: scheduledForISO
      },
      attemptId,
      candidateId,
      jobId: candidateDetails.job.id,
      scheduling: {
        immediate: false,
        scheduledFor: scheduledForISO,
        waitingTimeSeconds: CALL_WAITING_TIME,
        reason: `Mandatory waiting period of ${CALL_WAITING_TIME} seconds`
      },
      queue: {
        jobId: queueJob.id,
        status: queueJob.status,
        type: queueJob.type
      }
    };

  } catch (error) {
    console.error(`[CALL INITIATION] Error in call initialization for candidateId ${candidateId}:`, error);
    throw error;
  }
}