/**
 * Rate limiting plugin using Redis for storage
 */
import fp from 'fastify-plugin';
import { getRedisClient } from '../services/database/redisService.js';



async function rateLimitPlugin(fastify, options) {
  const redis = getRedisClient('sessions')

  // Rate limiting configuration
  const config = {
    global: { max: 1000, window: 60 * 1000 }, // 1000 requests per minute globally
    upload: { max: 10, window: 60 * 1000 },   // 10 uploads per minute
    api: { max: 100, window: 60 * 1000 },     // 100 API calls per minute per user
    webhook: { max: 100, window: 60 * 1000 },  // 50 webhook calls per minute per IP
  };

  async function checkRateLimit(key, limit) {
    const current = await redis.incr(key);
    if (current === 1) {
      await redis.expire(key, Math.ceil(limit.window / 1000));
    }
    return current <= limit.max;
  }

  fastify.addHook('preHandler', async (request, reply) => {
    try {
      // Skip rate limiting for OPTIONS requests (CORS preflight)
      if (request.method === 'OPTIONS') {
        return;
      }
      
      // Check if response already sent to prevent double response
      if (reply.sent) {
        return;
      }
      
      const ip = request.ip;
      const userId = request.user?.id?.toString(); // Convert BigInt to string
      
      // Global rate limit by IP
      const globalKey = `rate_limit:global:${ip}`;
      const globalAllowed = await checkRateLimit(globalKey, config.global);
      
      if (!globalAllowed) {
        if (!reply.sent) {
          return reply.status(429).send({ 
            error: 'Too many requests. Please try again later.',
            retryAfter: 60
          });
        }
        return;
      }

      // Specific endpoint rate limits
      if (request.url.includes('/upload')) {
        const uploadKey = `rate_limit:upload:${ip}`;
        const uploadAllowed = await checkRateLimit(uploadKey, config.upload);
        
        if (!uploadAllowed) {
          if (!reply.sent) {
            return reply.status(429).send({ 
              error: 'Too many upload requests. Please try again later.',
              retryAfter: 60
            });
          }
          return;
        }
      }

      // API rate limit per user
      if (userId && request.url.includes('/api/')) {
        const apiKey = `rate_limit:api:${userId}`;
        const apiAllowed = await checkRateLimit(apiKey, config.api);
        
        if (!apiAllowed) {
          if (!reply.sent) {
            return reply.status(429).send({ 
              error: 'API rate limit exceeded. Please try again later.',
              retryAfter: 60
            });
          }
          return;
        }
      }

      // Webhook rate limit
      if (request.url.includes('/webhook')) {
        const webhookKey = `rate_limit:webhook:${ip}`;
        const webhookAllowed = await checkRateLimit(webhookKey, config.webhook);
        
        if (!webhookAllowed) {
          if (!reply.sent) {
            return reply.status(429).send({ 
              error: 'Webhook rate limit exceeded.',
              retryAfter: 60
            });
          }
          return;
        }
      }
    } catch (error) {
      console.error('[RATE LIMIT] Error in rate limiting:', error);
      // Continue without rate limiting if there's an error
    }
  });

  // Close Redis connection when Fastify closes (works with graceful shutdown)
  fastify.addHook('onClose', async (instance) => {
    instance.log.info('🔄 Closing Redis connection for rate limiting...');
    try {
      if (redis && redis.status === 'ready') {
        await redis.quit();
        instance.log.info('✅ Rate limiting Redis connection closed gracefully');
      }
    } catch (error) {
      instance.log.error(`❌ Error closing rate limiting Redis connection: ${error.message}`);
    }
  });
}

export default fp(rateLimitPlugin);
