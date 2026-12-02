/**
 * Common Interview Bot Service
 * Shared bot creation logic for all interview types (Azure, Google, Manual)
 */

/**
 * Check if Recall.ai is configured
 * @returns {Boolean}
 */
export function isBotServiceConfigured() {
  return !!process.env.RECALL_AI_KEY;
}

/**
 * Check if meeting platform is supported by Recall.ai
 * @param {String} meetLink - Meeting link
 * @returns {Boolean}
 */
export function isSupportedPlatform(meetLink) {
  if (!meetLink) return false;
  
  const supportedPlatforms = [
    'meet.google.com',
    'zoom.us',
    'teams.microsoft.com',
    'teams.live.com'
  ];
  
  return supportedPlatforms.some(platform => meetLink.includes(platform));
}

/**
 * Check if bot should be created
 * @param {String} meetLink - Meeting link
 * @returns {Boolean}
 */
export function shouldCreateBot(meetLink) {
  return isBotServiceConfigured() && isSupportedPlatform(meetLink);
}

/**
 * Create Recall.ai bot for interview recording
 * @param {String} meetLink - Meeting link
 * @param {Object} interviewDetails - Interview metadata
 * @param {String} interviewType - Type of interview (azure|google|manual)
 * @returns {Promise<Object|null>} - Bot object or null
 */
export async function createRecallBot(meetLink, interviewDetails, interviewType) {
  const logPrefix = `[${interviewType.toUpperCase()} BOT]`;
  
  if (!isBotServiceConfigured()) {
    console.log(`${logPrefix} Recall.ai key not configured`);
    return null;
  }

  if (!meetLink) {
    console.log(`${logPrefix} No meeting link provided`);
    return null;
  }

  if (!isSupportedPlatform(meetLink)) {
    console.log(`${logPrefix} Meeting platform not supported: ${meetLink}`);
    return null;
  }

  try {
    const { createInterviewBot } = await import("../recallBotService.js");
    
    const bot = await createInterviewBot(meetLink, {
      levelAttemptId: interviewDetails.levelAttemptId,
      candidateName: interviewDetails.candidateName,
      jobId: interviewDetails.jobId,
      jobTitle: interviewDetails.jobTitle,
      organizationId: interviewDetails.organizationId,
      participantCount: interviewDetails.participantCount,
      timezone: interviewDetails.timezone,
      scheduledDateTime: interviewDetails.scheduledDateTime,
      duration: interviewDetails.duration,
      interviewType
    });
    
    console.log(`${logPrefix} Created bot ${bot.id} for ${interviewType} interview`);
    return bot;
  } catch (error) {
    console.error(`${logPrefix} Error creating bot:`, error);
    return null;
  }
}

/**
 * Create bot asynchronously (non-blocking)
 * @param {String} meetLink - Meeting link
 * @param {Object} interviewDetails - Interview metadata
 * @param {String} interviewType - Type of interview (azure|google|manual)
 * @returns {Promise<Object|null>} - Bot object or null
 */
export async function createBotAsync(meetLink, interviewDetails, interviewType = 'manual') {
  try {
    return await createRecallBot(meetLink, interviewDetails, interviewType);
  } catch (error) {
    const logPrefix = interviewType ? `[${interviewType.toUpperCase()} BOT]` : '[BOT]';
    console.error(`${logPrefix} Error in async bot creation:`, error);
    return null;
  }
}
