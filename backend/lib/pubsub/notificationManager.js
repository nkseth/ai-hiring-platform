/**
 * Simplified Redis Pub/Sub for SSE
 * Uses connection pool for publishing, creates subscribers on-demand
 * 
 * Features:
 * - Dedicated publisher connection (shared, non-blocking)
 * - On-demand subscriber connections (one per SSE client)
 * - Automatic cleanup on unsubscribe
 * - Batch publishing support
 */

import { getPubSubConnection, createSubscriber } from '../redis/connectionManager.js';

let publisherInstance = null;

function getPublisher() {
  try {
    if (!publisherInstance || ['end', 'close'].includes(publisherInstance.status)) {
      publisherInstance = getPubSubConnection();
    }

    if (!publisherInstance) {
      throw new Error('Publisher connection unavailable');
    }

    return publisherInstance;
  } catch (error) {
    const message = error?.message || String(error);
    throw new Error(`[PUBSUB] Publisher connection unavailable: ${message}`);
  }
}

/**
 * Publish job update to Redis channel
 * Non-blocking - uses dedicated pub/sub connection
 */
export async function publishJobUpdate(jobId, data) {
  try {
    const publisher = getPublisher();
    const channel = `job-updates:${jobId}`;
    const message = JSON.stringify({
      ...data,
      timestamp: Date.now(),
      jobId
    });
    
    const subscribers = await publisher.publish(channel, message);
    console.log(`[PUBSUB] Published to job ${jobId} (${subscribers} subscribers)`);
    
    return subscribers;
  } catch (error) {
    console.error(`[PUBSUB] Failed to publish to job ${jobId}:`, error.message);
    throw error;
  }
}

/**
 * Subscribe to job updates
 * Creates new subscriber connection (required for pub/sub)
 * Returns unsubscribe function for cleanup
 * 
 * @param {string} jobId - Job ID to subscribe to
 * @param {Function} callback - Called when message received
 * @returns {Promise<Function>} Unsubscribe function
 */
export async function subscribeToJob(jobId, callback) {
  const subscriber = createSubscriber();
  const channel = `job-updates:${jobId}`;
  
  // Handle messages
  subscriber.on('message', (ch, msg) => {
    if (ch === channel) {
      try {
        const data = JSON.parse(msg);
        callback(data);
      } catch (error) {
        console.error(`[PUBSUB] Failed to parse message from job ${jobId}:`, error.message);
      }
    }
  });
  
  // Handle subscription errors
  subscriber.on('error', (err) => {
    console.error(`[PUBSUB] Subscriber error for job ${jobId}:`, err.message);
  });
  
  // Subscribe to channel
  try {
    await subscriber.subscribe(channel);
    console.log(`[PUBSUB] Subscribed to job ${jobId}`);
  } catch (error) {
    console.error(`[PUBSUB] Failed to subscribe to job ${jobId}:`, error.message);
    await subscriber.quit();
    throw error;
  }
  
  // Return cleanup function
  return async () => {
    try {
      await subscriber.unsubscribe(channel);
      await subscriber.quit();
      console.log(`[PUBSUB] Unsubscribed from job ${jobId}`);
    } catch (error) {
      console.error(`[PUBSUB] Error unsubscribing from job ${jobId}:`, error.message);
      // Force quit even if unsubscribe fails
      try {
        await subscriber.disconnect();
      } catch (disconnectError) {
        console.error(`[PUBSUB] Error disconnecting subscriber:`, disconnectError.message);
      }
    }
  };
}

/**
 * Publish multiple updates in batch
 * Uses Redis pipeline for better performance
 * 
 * @param {Array} updates - Array of {jobId, data} objects
 */
export async function publishBatchUpdates(updates) {
  if (!updates || updates.length === 0) {
    return;
  }
  
  try {
    const publisher = getPublisher();
    const pipeline = publisher.pipeline();
    
    updates.forEach(({ jobId, data }) => {
      const channel = `job-updates:${jobId}`;
      const message = JSON.stringify({
        ...data,
        timestamp: Date.now(),
        jobId
      });
      pipeline.publish(channel, message);
    });
    
    const results = await pipeline.exec();
    console.log(`[PUBSUB] Batch published ${updates.length} updates`);
    
    return results;
  } catch (error) {
    console.error(`[PUBSUB] Failed to publish batch updates:`, error.message);
    throw error;
  }
}

/**
 * Publish to multiple jobs at once
 * Useful for broadcasting updates to related jobs
 * 
 * @param {Array<string>} jobIds - Array of job IDs
 * @param {Object} data - Data to publish to all jobs
 */
export async function publishToMultipleJobs(jobIds, data) {
  if (!jobIds || jobIds.length === 0) {
    return;
  }
  
  const updates = jobIds.map(jobId => ({ jobId, data }));
  return publishBatchUpdates(updates);
}

/**
 * Get subscriber count for a job
 * Useful for monitoring SSE connections
 * 
 * @param {string} jobId - Job ID
 * @returns {Promise<number>} Number of active subscribers
 */
export async function getSubscriberCount(jobId) {
  try {
    const publisher = getPublisher();
    const channel = `job-updates:${jobId}`;
    const count = await publisher.pubsub('NUMSUB', channel);
    
    // NUMSUB returns [channel, count] pairs
    return count[1] || 0;
  } catch (error) {
    console.error(`[PUBSUB] Failed to get subscriber count for job ${jobId}:`, error.message);
    return 0;
  }
}

/**
 * Get all active channels (for monitoring)
 * 
 * @returns {Promise<Array<string>>} Array of active channel names
 */
export async function getActiveChannels() {
  try {
    const publisher = getPublisher();
    const channels = await publisher.pubsub('CHANNELS', 'job-updates:*');
    return channels;
  } catch (error) {
    console.error('[PUBSUB] Failed to get active channels:', error.message);
    return [];
  }
}

/**
 * Close publisher connection (for graceful shutdown)
 */
export async function closePublisher() {
  try {
    // Publisher connection is managed by connection pool
    // This is a no-op but kept for API compatibility
    console.log('[PUBSUB] Publisher close requested (managed by pool)');
  } catch (error) {
    console.error('[PUBSUB] Error closing publisher:', error.message);
  }
}

// Re-export for backward compatibility
export { getPubSubConnection };
