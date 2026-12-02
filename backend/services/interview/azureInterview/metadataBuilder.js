/**
 * Azure Interview Metadata Builder Service
 * Handles building and updating comprehensive metadata for Microsoft Teams/Outlook interviews
 */

/**
 * Build comprehensive metadata for Azure interview
 * @param {Object} interviewData - Complete interview information
 * @param {String} timezone - Organization timezone
 * @returns {Object} - Structured metadata
 */
export function buildAzureInterviewMetadata(interviewData, timezone) {
  return {
    // Interview Type & Platform
    interviewType: interviewData.type || 'microsoft',
    interviewCategory: interviewData.interviewType || 'technical',
    platform: interviewData.type || 'microsoft',
    
    // Scheduling Details
    schedulingDetails: {
      scheduledDateTime: interviewData.scheduledDateTime,
      duration: interviewData.duration,
      timezone: timezone,
      status: interviewData.status || 'SCHEDULED',
      createdAt: new Date().toISOString(),
      createdBy: interviewData.createdBy,
      interviewerId: interviewData.interviewerId,
      automated: interviewData.automated || false
    },

    // Meeting Details
    meetingDetails: {
      meetLink: interviewData.meetLink || null,
      meetingPlatform: 'Microsoft Teams',
      azureEventId: interviewData.azureEventId || null,
      eventId: interviewData.azureEventId || null,
      interviewBlockId: interviewData.interviewBlockId || null,
      predefinedBlockBooked: interviewData.predefinedBlockBooked || false,
      originalEventId: interviewData.originalEventId || null,
      calendarType: 'azure',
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
      description: interviewData.description || null
    },

    // Recording/Bot Details - will be updated later
    recordingDetails: {
      recordingEnabled: false,
      recallBotId: null,
      recallBotStatus: null
    },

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
 * Update metadata with candidateInterview record details (including ID)
 * @param {Object} currentMetadata - Existing metadata
 * @param {Object} candidateInterview - Created CandidateInterview record
 * @returns {Object} - Updated metadata
 */
export function updateMetadataWithInterviewRecord(currentMetadata, candidateInterview) {
  return {
    ...currentMetadata,
    candidateInterviewRecord: {
      candidateInterviewId: candidateInterview.id,
      createdAt: candidateInterview.createdAt.toISOString(),
      status: candidateInterview.status,
      interviewType: candidateInterview.interviewType,
      eventId: candidateInterview.eventId
    },
    timestamps: {
      ...(currentMetadata.timestamps || {}),
      interviewRecordCreatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    }
  };
}

/**
 * Update metadata with bot details (including join and video URLs)
 * @param {Object} currentMetadata - Existing metadata
 * @param {Object} bot - Recall.ai bot object
 * @param {Object} interviewData - Interview data
 * @returns {Object} - Updated metadata
 */
export function updateMetadataWithBotDetails(currentMetadata, bot, interviewData) {
  return {
    ...currentMetadata,
    recordingDetails: {
      recordingEnabled: true,
      recallBotId: bot.id,
      recallBotStatus: bot.status_changes?.[0]?.code || 'created',
      recallBotScheduledAt: bot.scheduled_at || null,
      botCreatedAt: new Date().toISOString(),
      botJoinUrl: bot.join_url || null,
      botVideoUrl: bot.video_url || null
    },
    timestamps: {
      ...(currentMetadata.timestamps || {}),
      botCreatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    }
  };
}

/**
 * Build recording details for bot
 * @param {Object} bot - Recall.ai bot object
 * @returns {Object} - Recording details
 */
export function buildRecordingDetails(bot) {
  if (!bot) {
    return {
      recordingEnabled: false,
      recallBotId: null,
      recallBotStatus: null,
      botJoinUrl: null,
      botVideoUrl: null
    };
  }

  return {
    recordingEnabled: true,
    recallBotId: bot.id,
    recallBotStatus: bot.status_changes?.[0]?.code || 'created',
    recallBotScheduledAt: bot.scheduled_at || null,
    botCreatedAt: new Date().toISOString(),
    botJoinUrl: bot.join_url || null,
    botVideoUrl: bot.video_url || null
  };
}
