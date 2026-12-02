/**
 * Redis Health Check Middleware
 * 
 * Checks Redis connection health BEFORE allowing critical operations.
 * Prevents creating database entries when queue is unavailable.
 */

import { checkRedisHealth } from '../lib/redis/connectionManager.js';

/**
 * Middleware to check Redis/Queue health before critical operations
 * Use this on routes that create jobs (resume upload, screening, etc.)
 */
export const checkQueueHealth = async (request, reply) => {
  try {
    const isHealthy = await checkRedisHealth();
    
    if (!isHealthy) {
      return reply.status(503).send({
        success: false,
        error: 'SERVICE_UNAVAILABLE',
        message: 'Job processing service is temporarily unavailable. Please try again in a few moments.',
        details: {
          queueStatus: 'unhealthy',
          reason: 'Redis connection is down or unreachable'
        },
        retryAfter: 30, // Seconds
        userMessage: 'Our system is currently experiencing connectivity issues. Please wait a moment and try again.'
      });
    }
    
    // Health check passed, continue with request
    request.queueHealthy = true;
  } catch (error) {
    console.error('[QUEUE HEALTH] Health check error:', error);
    
    // Fail-safe: If health check itself fails, block the request
    return reply.status(503).send({
      success: false,
      error: 'SERVICE_UNAVAILABLE',
      message: 'Unable to verify job processing service status. Please try again shortly.',
      userMessage: 'We are experiencing technical difficulties. Please try again in a few moments.',
      retryAfter: 30
    });
  }
};

/**
 * Less strict health check - logs warning but allows operation
 * Use for non-critical operations
 */
export const warnIfQueueUnhealthy = async (request, reply) => {
  try {
    const isHealthy = await checkRedisHealth();
    
    if (!isHealthy) {
      console.warn(`[QUEUE HEALTH] Warning: Queue unhealthy for request ${request.method} ${request.url}`);
    }
    
    request.queueHealthy = isHealthy;
  } catch (error) {
    console.error('[QUEUE HEALTH] Health check error:', error);
    request.queueHealthy = false;
  }
};

/**
 * Get current queue health data
 */
export const getQueueHealthData = async () => {
  try {
    const isHealthy = await checkRedisHealth();

    return {
      success: true,
      healthy: isHealthy,
      status: isHealthy ? 'operational' : 'degraded',
      redis: {
        connected: isHealthy
      },
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    return {
      success: false,
      healthy: false,
      status: 'error',
      error: error.message,
      redis: {
        connected: false
      },
      timestamp: new Date().toISOString()
    };
  }
};

/**
 * Get current queue health status (route handler)
 */
export const getQueueHealthStatus = async (request, reply) => {
  const data = await getQueueHealthData();
  if (!data.success) {
    return reply.status(500).send(data);
  }

  return reply.send(data);
};

export default checkQueueHealth;
