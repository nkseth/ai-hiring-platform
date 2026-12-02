import { initializeCallForCandidate } from "../scheduling/callInitiationService.js";

/**
 * Initialize a screening call for a candidate
 * All calls are scheduled with CALLWAITINGTIME delay (no immediate calls)
 * @param {Object} params - Parameters for call initialization
 * @param {number|string} params.candidateId - The ID of the candidate
 * @param {Object} params.prisma - Prisma database client instance
 * @param {Object} [params.options={}] - Additional options (reserved for future use)
 * @returns {Promise<Object>} Call initialization result
 * @throws {Error} When validation fails or call initialization fails
 */
export async function initializeScreeningCall({ candidateId, prisma, options = {} }) {
  try {
    // Validate candidate ID
    if (!candidateId || isNaN(Number(candidateId))) {
      const error = new Error('Invalid candidate ID provided');
      error.statusCode = 400;
      throw error;
    }

    const result = await initializeCallForCandidate(Number(candidateId), prisma, options);

    // All calls are now scheduled
    return {
      success: true,
      elevenLabs: null,
      call: {
        status: 'scheduled',
        scheduledFor: result.scheduling.scheduledFor,
        waitingTimeSeconds: result.scheduling.waitingTimeSeconds
      },
      attemptId: result.attemptId,
      candidateId: result.candidateId,
      jobId: result.jobId,
      scheduling: result.scheduling,
      message: `Call scheduled for ${result.scheduling.scheduledFor} - ${result.scheduling.reason}`
    };
  } catch (error) {
    console.error('Call initialization error:', error);
    
    // Handle specific error types and add appropriate status codes
    if (error.message.includes('not found')) {
      error.statusCode = 404;
      throw error;
    }
    
    if (error.message.includes('phone number')) {
      error.statusCode = 400;
      throw error;
    }
    
    if (error.message.includes('ElevenLabs') || error.message.includes('Call service')) {
      const callServiceError = new Error('Failed to initialize call with telephony service');
      callServiceError.statusCode = 502;
      callServiceError.originalError = error.message;
      throw callServiceError;
    }

    // Generic error handling
    const genericError = new Error('Failed to initialize call');
    genericError.statusCode = 500;
    genericError.originalError = error.message;
    throw genericError;
  }
}

