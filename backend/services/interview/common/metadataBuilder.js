/**
 * Common Interview Metadata Service
 * Shared metadata building functions for all interview types (Azure, Google, Manual)
 */

/**
 * Update metadata with candidate interview record
 * @param {Object} currentMetadata - Existing metadata
 * @param {Object} candidateInterview - CandidateInterview record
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
 * @returns {Object} - Updated metadata
 */
export function updateMetadataWithBotDetails(currentMetadata, bot) {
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

/**
 * Build participant details section
 * @param {String} candidateName - Candidate name
 * @param {String} candidateEmail - Candidate email
 * @param {Array<String>} participantEmails - All participant emails
 * @returns {Object} - Participant details
 */
export function buildParticipantDetails(candidateName, candidateEmail, participantEmails) {
  return {
    candidateName,
    candidateEmail,
    participantEmails: participantEmails || [],
    participantCount: (participantEmails || []).length,
    interviewerEmails: (participantEmails || []).filter(
      email => email !== candidateEmail
    )
  };
}

/**
 * Build job context section
 * @param {Number} jobId - Job ID
 * @param {String} jobTitle - Job title
 * @param {Number} organizationId - Organization ID
 * @param {String} organizationName - Organization name
 * @returns {Object} - Job context
 */
export function buildJobContext(jobId, jobTitle, organizationId, organizationName) {
  return {
    jobId,
    jobTitle,
    organizationId,
    organizationName
  };
}

/**
 * Build interview content section
 * @param {String} title - Interview title
 * @param {String} description - Interview description
 * @returns {Object} - Interview content
 */
export function buildInterviewContent(title, description) {
  return {
    title,
    description: description || null
  };
}

/**
 * Build scheduling details section
 * @param {Object} params - Scheduling parameters
 * @returns {Object} - Scheduling details
 */
export function buildSchedulingDetails(params) {
  const {
    scheduledDateTime,
    duration,
    timezone,
    status = 'SCHEDULED',
    createdBy,
    interviewerId,
    automated = false
  } = params;
  
  return {
    scheduledDateTime,
    duration,
    timezone,
    status,
    createdAt: new Date().toISOString(),
    createdBy,
    interviewerId,
    automated
  };
}

/**
 * Build timestamps section
 * @param {String} scheduledFor - Scheduled date/time
 * @returns {Object} - Timestamps
 */
export function buildTimestamps(scheduledFor) {
  return {
    attemptCreatedAt: new Date().toISOString(),
    scheduledFor,
    lastUpdated: new Date().toISOString()
  };
}
