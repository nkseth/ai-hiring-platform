/**
 * Manual Interview Metadata Builder
 * Builds comprehensive metadata structure for manual interviews
 */

/**
 * Build comprehensive interview metadata
 * 
 * @param {Object} interviewData - Interview data
 * @param {Object|null} botDetails - Bot recording details (optional)
 * @param {Object|null} candidateInterviewDetails - CandidateInterview record details (optional)
 * @returns {Object} Comprehensive metadata structure
 */
export function buildManualInterviewMetadata(interviewData, botDetails = null, candidateInterviewDetails = null) {
  return {
    // Interview Type & Platform
    interviewType: interviewData.type || 'manual',
    interviewCategory: interviewData.interviewType || 'technical',
    platform: 'manual',
    
    // Scheduling Details
    schedulingDetails: {
      scheduledDateTime: interviewData.scheduledDateTime,
      duration: interviewData.duration,
      timezone: interviewData.timezone,
      status: interviewData.status || 'SCHEDULED',
      createdAt: new Date().toISOString(),
      createdBy: interviewData.createdBy,
      interviewerId: interviewData.interviewerId,
      automated: false
    },

    // Meeting Details
    meetingDetails: {
      meetLink: interviewData.meetLink || null,
      meetingPlatform: detectMeetingPlatform(interviewData.meetLink),
      googleEventId: null,
      azureEventId: null,
      eventId: null,
      interviewBlockId: null,
      predefinedBlockBooked: false,
      originalEventId: null,
      calendarType: null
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

    // Recording/Bot Details
    recordingDetails: buildRecordingDetails(botDetails),

    // CandidateInterview Record Details (NEW)
    candidateInterviewRecord: candidateInterviewDetails ? {
      candidateInterviewId: candidateInterviewDetails.id,
      createdAt: candidateInterviewDetails.createdAt || new Date().toISOString(),
      status: candidateInterviewDetails.status || 'SCHEDULED',
      interviewType: candidateInterviewDetails.interviewType || 'manual'
    } : null,

    // Raw Interview Data (for backwards compatibility and debugging)
    rawInterviewData: interviewData,
    
    // Timestamps
    timestamps: {
      attemptCreatedAt: new Date().toISOString(),
      scheduledFor: interviewData.scheduledDateTime,
      lastUpdated: new Date().toISOString(),
      botCreatedAt: botDetails ? new Date().toISOString() : null
    }
  };
}

/**
 * Detect meeting platform from URL
 */
function detectMeetingPlatform(meetLink) {
  if (!meetLink) return null;
  
  if (meetLink.includes('meet.google.com')) return 'Google Meet';
  if (meetLink.includes('teams.microsoft.com') || meetLink.includes('teams.live.com')) return 'Microsoft Teams';
  if (meetLink.includes('zoom.us')) return 'Zoom';
  
  return 'Other';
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
 * Update metadata with bot details
 * 
 * @param {Object} currentMetadata - Current metadata object
 * @param {Object} botDetails - Bot details from Recall.ai
 * @returns {Object} Updated metadata
 */
export function updateMetadataWithBotDetails(currentMetadata, botDetails) {
  return {
    ...currentMetadata,
    recordingDetails: {
      recallBotId: botDetails.id,
      recallBotStatus: botDetails.status_changes?.[0]?.code || 'created',
      recallBotScheduledAt: botDetails.scheduled_at || null,
      recordingEnabled: true,
      botCreatedAt: new Date().toISOString(),
      botJoinUrl: botDetails.join_url || null,
      botVideoUrl: botDetails.video_url || null
    },
    timestamps: {
      ...(currentMetadata.timestamps || {}),
      botCreatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    }
  };
}

/**
 * Update metadata with CandidateInterview details
 * 
 * @param {Object} currentMetadata - Current metadata object
 * @param {Object} candidateInterview - CandidateInterview record
 * @returns {Object} Updated metadata
 */
export function updateMetadataWithInterviewRecord(currentMetadata, candidateInterview) {
  return {
    ...currentMetadata,
    candidateInterviewRecord: {
      candidateInterviewId: candidateInterview.id,
      createdAt: candidateInterview.createdAt || new Date().toISOString(),
      status: candidateInterview.status || 'SCHEDULED',
      interviewType: candidateInterview.interviewType || 'manual'
    },
    timestamps: {
      ...(currentMetadata.timestamps || {}),
      lastUpdated: new Date().toISOString()
    }
  };
}
