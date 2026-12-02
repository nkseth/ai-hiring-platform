/**
 * Redis Publisher Module - Backward Compatibility Wrapper
 * 
 * DEPRECATED: This file now wraps the new connection pool architecture.
 * New code should use: import { publishJobUpdate } from '../../lib/pubsub/notificationManager.js'
 * 
 * This wrapper maintains backward compatibility for existing code.
 */

import { publishJobUpdate, getPubSubConnection } from '../../lib/pubsub/notificationManager.js';
import { closePublisher } from '../../lib/pubsub/notificationManager.js';

// Get publisher from new connection pool
const getRedis = () => getPubSubConnection();

// Backward compatibility - closeRedisPublisherConnection now uses new architecture
export const closeRedisPublisherConnection = async () => {
    try {
        console.log('[REDIS] PUBSUB: Closing shared connection...');
        await closePublisher();
        console.log('[REDIS] PUBSUB: Connection closed successfully');
    } catch (err) {
        console.error('[REDIS] PUBSUB: Error during shutdown:', err);
    }
};

/**
 * Publish job update to Redis for SSE notifications
 * BACKWARD COMPATIBILITY WRAPPER - Uses new connection pool
 * 
 * @param {string} jobId - The job ID to publish updates for
 * @param {Object} update - Update object with job status information
 * @param {number} update.progressPercent - Progress percentage (0-100)
 * @param {string} update.candidateId - Candidate ID
 * @param {string} update.eventType - Event type (PROCESSING, SOURCING, etc.)
 * @param {string} update.status - Status (PROCESSING, COMPLETED, FAILED, etc.)
 * @param {string} update.message - Human-readable status message
 * @param {string} update.error - Error message if applicable
 * @param {number} update.attemptNumber - Current attempt number
 * @param {number} update.maxAttempts - Maximum number of attempts
 * 
 * @example
 * await publishJobUpdateToRedis(jobId, {
 *   progressPercent: 50,
 *   candidateId: '123',
 *   eventType: 'SOURCING',
 *   status: 'PROCESSING',
 *   message: 'Processing resume'
 * });
 */
export async function publishJobUpdateToRedis(jobId, { 
    progressPercent, 
    candidateId, 
    eventType = "PROCESSING", 
    status = "PROCESSING",
    message = null,
    error = null,
    errorCategory = null,
    attemptNumber = null,
    maxAttempts = null,
    ...additionalData
}) {
    const update = {
        jobId,
        candidateId,
        eventType,
        status,
        progressPercent,
        message,
        error,
        errorCategory,
        attemptNumber,
        maxAttempts,
        timestamp: new Date().toISOString(),
        ...additionalData
    };
    
    // Remove null/undefined values to keep the payload clean
    Object.keys(update).forEach(key => {
        if (update[key] === null || update[key] === undefined) {
            delete update[key];
        }
    });
    
    console.log(`[REDIS PUBLISH] Publishing to job: ${jobId}, update:`, update);

    // Fire-and-forget publish to avoid blocking worker execution
    // Uses new connection pool's publishJobUpdate
    void (async () => {
        try {
            await publishJobUpdate(jobId, update);
        } catch (redisError) {
            console.error(`[REDIS PUBLISH ERROR] Failed to publish to job ${jobId}:`, redisError);
            // Don't throw - Redis publish failure shouldn't break the workflow
        }
    })();
}

/**
 * Get the Redis client for direct access if needed
 * 
 * @returns {Object} Redis client instance
 */
export { getRedis };

export default {
    publishJobUpdateToRedis,
    getRedis,
    closeRedisPublisherConnection
};
