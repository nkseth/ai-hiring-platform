import { createLevelAttempt, findStageProgressForStage } from "../../utils/attemptService.js";

/**
 * Interview Metadata Builder
 * Creates comprehensive metadata structure for interview attempts
 */

/**
 * Build comprehensive interview metadata
 * 
 * @param {Object} interviewData - Interview data
 * @param {Object|null} botDetails - Bot recording details (optional)
 * @returns {Object} Comprehensive metadata structure
 */
export function buildInterviewMetadata(interviewData, botDetails = null) {
  return {
    // Interview Type & Platform
    interviewType: interviewData.type || 'automated',
    interviewCategory: interviewData.interviewType || 'technical',
    platform: interviewData.type || 'automated',
    
    // Scheduling Details
    schedulingDetails: {
      scheduledDateTime: interviewData.scheduledDateTime,
      duration: interviewData.duration,
      timezone: interviewData.timezone,
      status: interviewData.status || 'SCHEDULED',
      createdAt: new Date().toISOString(),
      createdBy: interviewData.createdBy,
      interviewerId: interviewData.interviewerId,
      automated: interviewData.automated || false
    },

    // Meeting Details
    meetingDetails: {
      meetLink: interviewData.meetLink || null,
      meetingPlatform: getMeetingPlatform(interviewData.type),
      googleEventId: interviewData.googleEventId || null,
      azureEventId: interviewData.azureEventId || null,
      eventId: interviewData.googleEventId || interviewData.azureEventId || null,
      interviewBlockId: interviewData.interviewBlockId || null,
      predefinedBlockBooked: interviewData.predefinedBlockBooked || false,
      originalEventId: interviewData.originalEventId || null,
      calendarType: interviewData.type === 'google' ? 'google' : interviewData.type === 'microsoft' ? 'azure' : null,
      teamsMetadata: interviewData.teamsMetadata || null,
      calendarMetadata: interviewData.calendarMetadata || null
    },

    // Participant Details
    participantDetails: {
      candidateName: interviewData.candidateName,
      candidateEmail: interviewData.candidateEmail,
      participantEmails: interviewData.participantEmails || [],
      participantCount: (interviewData.participantEmails || []).length,
      interviewerEmails: (interviewData.participantEmails || []).filter(
        email => email !== interviewData.candidateEmail
      )
    },

    // Job Context
    jobContext: {
      jobId: interviewData.jobId,
      jobTitle: interviewData.jobTitle,
      organizationId: interviewData.organizationId,
      organizationName: interviewData.organizationName
    },

    // Interview Content
    interviewContent: {
      title: interviewData.title,
      description: interviewData.description || 'Interview scheduled via hireflow.example.com'
    },

    // Recording/Bot Details
    recordingDetails: buildRecordingDetails(botDetails),

    // Auto-Progression Specific (if automated)
    ...(interviewData.automated && {
      autoProgressionDetails: {
        isAutomated: true,
        slotSelectionMethod: 'first_available',
        calendarBlockUsed: interviewData.interviewBlockId || null,
        blockOriginalTitle: interviewData.originalBlockTitle || null,
        bookingTimestamp: new Date().toISOString()
      }
    }),

    // Raw Interview Data (for backwards compatibility and debugging)
    rawInterviewData: interviewData,
    
    // Timestamps
    timestamps: {
      attemptCreatedAt: new Date().toISOString(),
      scheduledFor: interviewData.scheduledDateTime,
      lastUpdated: new Date().toISOString()
    }
  };
}

/**
 * Get meeting platform based on interview type
 */
function getMeetingPlatform(type) {
  const platforms = {
    'google': 'Google Meet',
    'microsoft': 'Microsoft Teams',
    'azure': 'Microsoft Teams',
    'manual': 'Manual',
    'automated': 'Auto-scheduled'
  };
  return platforms[type] || 'Unknown';
}

/**
 * Build recording details structure
 */
function buildRecordingDetails(botDetails) {
  if (!botDetails) {
    return {
      recordingEnabled: false,
      recallBotId: null,
      recallBotStatus: null,
      recallBotScheduledAt: null,
      botCreatedAt: null,
      botJoinUrl: null,
      botVideoUrl: null
    };
  }

  return {
    recordingEnabled: true,
    recallBotId: botDetails.id,
    recallBotStatus: botDetails.status_changes?.[0]?.code || 'created',
    recallBotScheduledAt: botDetails.scheduled_at || null,
    botCreatedAt: new Date().toISOString(),
    botJoinUrl: botDetails.join_url || null,
    botVideoUrl: botDetails.video_url || null
  };
}

/**
 * Create interview level attempt with comprehensive metadata
 * 
 * @param {Object} tx - Prisma transaction client
 * @param {number} candidateId - Candidate ID
 * @param {Object} interviewData - Interview data
 * @param {Object|null} botDetails - Bot recording details (optional)
 * @returns {Promise<Object>} Created level attempt
 */
export async function createInterviewLevelAttempt(tx, candidateId, interviewData, botDetails = null) {
  try {
    const stageProgress = await findStageProgressForStage(tx, candidateId, 'INTERVIEW');

    if (!stageProgress) {
      throw new Error(`No IN_PROGRESS StageProgress found for INTERVIEW stage for candidate ${candidateId}`);
    }

    const comprehensiveMetadata = buildInterviewMetadata(interviewData, botDetails);

    return await createLevelAttempt(tx, {
      stageProgressId: stageProgress.id,
      candidateId: Number(candidateId),
      jobId: Number(interviewData.jobId),
      organizationId: Number(interviewData.organizationId),
      attemptType: 'INTERVIEW',
      metadata: comprehensiveMetadata,
      stageProgressDetails: {
        stageProgressId: stageProgress.id,
        stageName: stageProgress.stage?.stageName || stageProgress.name,
        stageType: stageProgress.stageType
      }
    });
  } catch (error) {
    console.error('[METADATA] Error creating interview level attempt:', error);
    throw error;
  }
}

/**
 * Build interview data object for database storage
 * 
 * @param {Object} params - Interview parameters
 * @param {string} meetLink - Meeting link
 * @returns {Object} Interview data object
 */
export function buildInterviewData(params, meetLink) {
  const { candidate, job, availableSlot, interviewerId, organizationName, 
          organizationTimezone, interviewDuration, interviewType, calendarType } = params;

  const candidateName = `${candidate.firstName} ${candidate.lastName}`;
  const improvedTitle = `Interview - ${candidateName} for ${job.title}`;

  return {
    type: calendarType,
    candidateId: candidate.id,
    jobId: job.id,
    jobTitle: job.title,
    organizationId: job.organizationId,
    organizationName: organizationName,
    interviewerId: interviewerId,
    title: improvedTitle,
    description: `Automated interview scheduled via hireflow.example.com`,
    scheduledDateTime: availableSlot.start,
    duration: interviewDuration,
    meetLink: meetLink,
    interviewType: interviewType,
    ...(calendarType === 'google' && { googleEventId: availableSlot.eventId }),
    ...(calendarType === 'microsoft' && { azureEventId: availableSlot.eventId }),
    candidateEmail: candidate.email,
    candidateName: candidateName,
    interviewBlockId: availableSlot.eventId,
    participantEmails: [candidate.email],
    predefinedBlockBooked: true,
    originalEventId: availableSlot.eventId,
    timezone: organizationTimezone,
    status: 'SCHEDULED',
    createdBy: interviewerId,
    automated: true
  };
}
