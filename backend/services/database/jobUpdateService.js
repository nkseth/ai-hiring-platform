import { publishJobUpdateToRedis as publishToRedis } from '../utils/redisPublisher.js';

/**
 * Centralized service for publishing job updates to Redis
 * This ensures consistent job update handling across all queue processors
 * Uses shared Redis connection from redisPublisher for optimal performance
 */

/**
 * Publish job update to Redis for SSE notifications
 * @param {string} jobId - The job ID
 * @param {Object} updateData - The update data to publish
 * @param {number} updateData.progressPercent - Progress percentage (0-100)
 * @param {string} updateData.eventType - Type of event (SOURCING, SCREENING, ASSESSMENT, etc.)
 * @param {string} updateData.status - Status (IN_PROGRESS, COMPLETED, FAILED)
 * @param {string} updateData.message - Human readable message
 * @param {string} [updateData.candidateId] - Candidate ID if available
 * @param {string} [updateData.attemptId] - Attempt ID if available
 * @param {string} [updateData.error] - Error message if status is FAILED
 * @param {boolean} [updateData.finalFailure] - Whether this is the final failure
 */
export async function publishJobUpdateToRedis(jobId, updateData) {
    try {
        // Use shared connection from redisPublisher
        await publishToRedis(jobId, {
            ...updateData,
            jobId
        });
        
        console.log(`[JOB UPDATE SERVICE] Published update for job ${jobId}:`, {
            eventType: updateData.eventType,
            status: updateData.status,
            progress: updateData.progressPercent
        });
    } catch (error) {
        console.error('[JOB UPDATE SERVICE] Failed to publish Redis update:', error);
        // Don't throw - this shouldn't fail the main job processing
    }
}

/**
 * Publish final job completion status
 * @param {string} jobId - The job ID
 * @param {Object} options - Completion options
 * @param {string} options.eventType - Type of event
 * @param {boolean} options.success - Whether the job succeeded
 * @param {string} [options.error] - Error message if failed
 * @param {string} [options.candidateId] - Candidate ID
 * @param {string} [options.attemptId] - Attempt ID
 */
export async function publishJobCompletion(jobId, options) {
    const { eventType, success, error, candidateId, attemptId } = options;
    
    await publishJobUpdateToRedis(jobId, {
        progressPercent: success ? 100 : 0,
        eventType,
        status: success ? 'COMPLETED' : 'FAILED',
        message: success 
            ? `${eventType} processing completed successfully`
            : `${eventType} processing failed: ${error}`,
        candidateId,
        attemptId,
        ...(error && { error }),
        finalFailure: !success
    });
}

/**
 * Publish job progress update
 * @param {string} jobId - The job ID
 * @param {Object} options - Progress options
 * @param {string} options.eventType - Type of event
 * @param {number} options.progressPercent - Progress percentage
 * @param {string} options.message - Progress message
 * @param {string} [options.candidateId] - Candidate ID
 * @param {string} [options.attemptId] - Attempt ID
 */
export async function publishJobProgress(jobId, options) {
    const { eventType, progressPercent, message, candidateId, attemptId } = options;
    
    await publishJobUpdateToRedis(jobId, {
        progressPercent,
        eventType,
        status: 'IN_PROGRESS',
        message,
        candidateId,
        attemptId
    });
}