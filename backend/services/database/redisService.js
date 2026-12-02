/**
 * Redis Service - Backward Compatibility Wrapper
 * 
 * DEPRECATED: This service now wraps the new connection pool architecture.
 * New code should use: import { getCacheConnection, getSessionsConnection } from '../../lib/redis/connectionManager.js'
 * 
 * This wrapper maintains backward compatibility for existing code.
 * 
 * ⚠️ MIGRATION NOTICE:
 * - BullMQ queues/workers → Already migrated to lib/redis/connectionManager.js
 * - Cache/Sessions → Now uses connection pool (Phase 4 complete)
 * - All connections consolidated into single pool with 5 total connections
 */

import { getCacheConnection, getSessionsConnection } from '../../lib/redis/connectionManager.js';

// Map connection types to new pool connections
const connectionMap = {
  cache: () => getCacheConnection(),
  sessions: () => getSessionsConnection(),
  default: () => getCacheConnection(),
  jobs: () => getCacheConnection(), // Legacy - not used anymore (BullMQ uses queue/worker connections)
  pubsub: () => getCacheConnection(), // Legacy - not used anymore (pubsub has dedicated connection)
};

/**
 * Get or create a Redis client for the specified connection type
 * BACKWARD COMPATIBILITY WRAPPER - Uses new connection pool
 * 
 * @param {string} connectionType - Type: 'cache', 'sessions', 'default'
 * @returns {Redis} Redis client instance from connection pool
 */
export function getRedisClient(connectionType = 'default') {
  const normalizedType = connectionType === 'default' ? 'cache' : connectionType;
  const connectionGetter = connectionMap[normalizedType] || connectionMap.default;
  return connectionGetter();
}

/**
 * Check if Redis connection is healthy
 * BACKWARD COMPATIBILITY WRAPPER
 * 
 * @param {string} connectionType - Connection type to check
 * @returns {Promise<boolean>} True if Redis is healthy and responding
 */
export async function checkRedisHealth(connectionType = 'cache') {
  try {
    const client = getRedisClient(connectionType);
    const result = await Promise.race([
      client.ping(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Ping timeout')), 5000))
    ]);
    return result === 'PONG';
  } catch (error) {
    console.error(`[REDIS] Health check failed for ${connectionType}:`, error.message);
    return false;
  }
}

/**
 * Close all Redis connections
 * BACKWARD COMPATIBILITY WRAPPER - Now managed by connection pool
 */
export async function closeAllConnections() {
  console.log('[REDIS] Close requested (managed by connection pool)');
  // Connection pool handles cleanup via lib/redis/connectionManager
}

/**
 * Get candidate's resume processing progress from Redis
 * UTILITY FUNCTION - Still uses Redis for tracking
 */
export async function getCandidateResumeProgress(candidateId) {
  try {
    const cacheClient = getRedisClient('cache');
    const key = `resume:progress:${candidateId}`;
    const progress = await cacheClient.get(key);
    
    if (!progress) {
      return null;
    }
    
    return JSON.parse(progress);
  } catch (error) {
    console.error(`[REDIS] Error getting resume progress for candidate ${candidateId}:`, error.message);
    return null;
  }
}

/**
 * Set candidate's resume processing progress in Redis
 * UTILITY FUNCTION - Still uses Redis for tracking
 */
export async function setCandidateResumeProgress(candidateId, progressData, ttlSeconds = 3600) {
  try {
    const cacheClient = getRedisClient('cache');
    const key = `resume:progress:${candidateId}`;
    
    await cacheClient.setex(
      key,
      ttlSeconds,
      JSON.stringify(progressData)
    );
    
    console.log(`[REDIS] Resume progress saved for candidate ${candidateId} (TTL: ${ttlSeconds}s)`);
    return true;
  } catch (error) {
    console.error(`[REDIS] Error setting resume progress for candidate ${candidateId}:`, error.message);
    return false;
  }
}

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default {
  // Main functions
  getRedisClient,
  checkRedisHealth,
  closeAllConnections,
  
  // Utility functions
  getCandidateResumeProgress,
  setCandidateResumeProgress,
};
