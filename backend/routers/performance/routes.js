/**
 * Performance monitoring routes
 * Provides endpoints for monitoring database performance and system health
 */

import performanceMonitor from '../../services/monitoring/PerformanceMonitor.js';
import { getQueryCacheService } from '../../services/cache/QueryCacheService.js';

async function performanceRoutes(fastify, options) {
  
  // Initialize performance monitor with fastify instance
  const monitor = new performanceMonitor.constructor(fastify);
  
  /**
   * GET /performance/metrics
   * Get current system performance metrics
   */
  fastify.get('/metrics', {
    schema: {
      tags: ['Performance'],
      summary: 'Get system performance metrics',
      response: {
        200: {
          type: 'object',
          properties: {
            system: { type: 'object' },
            database: { type: 'object' },
            cache: { type: 'object' },
            requests: { type: 'object' }
          }
        }
      }
    },
    preHandler: [fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const metrics = await performanceMonitor.getMetrics();
      return { success: true, data: metrics };
    } catch (error) {
      fastify.log.error('Failed to get performance metrics:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to retrieve performance metrics'
      });
    }
  });

  /**
   * GET /performance/health
   * Get system health check results
   */
  fastify.get('/health', {
    schema: {
      tags: ['Performance'],
      summary: 'Get system health status',
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                status: { type: 'string' },
                score: { type: 'number' },
                checks: { type: 'object' }
              }
            }
          }
        }
      }
    },
    preHandler: [fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const health = await performanceMonitor.healthCheck();
      return { success: true, data: health };
    } catch (error) {
      fastify.log.error('Health check failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Health check failed'
      });
    }
  });

  /**
   * GET /performance/slow-queries
   * Get recent slow query analysis
   */
  fastify.get('/slow-queries', {
    schema: {
      tags: ['Performance'],
      summary: 'Get slow query analysis',
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 }
        }
      }
    },
    preHandler: [fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const slowQueries = await performanceMonitor.getSlowQueryAnalysis();
      const limit = request.query.limit || 20;
      
      return { 
        success: true, 
        data: slowQueries.slice(0, limit),
        total: slowQueries.length
      };
    } catch (error) {
      fastify.log.error('Failed to get slow queries:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to retrieve slow queries'
      });
    }
  });

  /**
   * GET /performance/cache/stats
   * Get cache performance statistics
   */
  fastify.get('/cache/stats', {
    schema: {
      tags: ['Performance'],
      summary: 'Get cache performance statistics'
    },
    preHandler: [fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const cacheService = getQueryCacheService();
      const cacheStats = cacheService ? cacheService.getMetrics() : { 
        hits: 0, 
        misses: 0, 
        hitRate: '0%',
        message: 'Cache service not available'
      };
      return { success: true, data: cacheStats };
    } catch (error) {
      fastify.log.error('Failed to get cache stats:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to retrieve cache statistics'
      });
    }
  });

  /**
   * POST /performance/cache/clear
   * Clear application cache
   */
  fastify.post('/cache/clear', {
    schema: {
      tags: ['Performance'],
      summary: 'Clear application cache',
      body: {
        type: 'object',
        properties: {
          model: { 
            type: 'string',
            description: 'Specific model to clear (optional - clears all if not provided)'
          }
        }
      }
    },
    preHandler: [fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const { model } = request.body || {};
      const cacheService = getQueryCacheService();
      
      if (!cacheService) {
        return reply.code(503).send({
          success: false,
          error: 'Cache service not available'
        });
      }
      
      if (model) {
        await cacheService.invalidate(model);
        return { 
          success: true, 
          message: `Cache cleared for model: ${model}` 
        };
      } else {
        await cacheService.clear();
        return { 
          success: true, 
          message: 'All cache cleared successfully' 
        };
      }
    } catch (error) {
      fastify.log.error('Failed to clear cache:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to clear cache'
      });
    }
  });

  /**
   * GET /performance/historical
   * Get historical performance metrics
   */
  fastify.get('/historical', {
    schema: {
      tags: ['Performance'],
      summary: 'Get historical performance data',
      querystring: {
        type: 'object',
        properties: {
          count: { type: 'integer', minimum: 1, maximum: 100, default: 20 }
        }
      }
    },
    preHandler: [fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const count = request.query.count || 20;
      const historical = await performanceMonitor.getHistoricalMetrics(count);
      
      return { 
        success: true, 
        data: historical,
        count: historical.length
      };
    } catch (error) {
      fastify.log.error('Failed to get historical metrics:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to retrieve historical metrics'
      });
    }
  });

  /**
   * GET /performance/dashboard
   * Get performance dashboard data
   */
  fastify.get('/dashboard', {
    schema: {
      tags: ['Performance'],
      summary: 'Get performance dashboard overview'
    },
    preHandler: [fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const [metrics, health, slowQueries, historical] = await Promise.all([
        performanceMonitor.getMetrics(),
        performanceMonitor.healthCheck(),
        performanceMonitor.getSlowQueryAnalysis(),
        performanceMonitor.getHistoricalMetrics(10)
      ]);

      return { 
        success: true, 
        data: {
          overview: {
            health: health.status,
            score: health.score
          },
          current: metrics,
          slowQueries: slowQueries.slice(0, 5),
          trends: historical.map(h => ({
            timestamp: h.timestamp,
            avgResponseTime: h.database?.avgResponseTime,
            cacheHitRate: h.cache?.hitRate,
            memory: h.system?.memory?.heapUsed
          }))
        }
      };
    } catch (error) {
      fastify.log.error('Failed to get dashboard data:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to retrieve dashboard data'
      });
    }
  });
}

export default performanceRoutes;