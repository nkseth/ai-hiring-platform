/**
 * Simple Performance Monitoring Service
 * Basic monitoring with Redis integration
 */

import { queryMetrics } from '../../plugins/prisma.js';
import { getQueryCacheService } from '../cache/QueryCacheService.js';
import { getRedisClient } from '../database/redisService.js';

class PerformanceMonitor {
  constructor(fastify = null) {
    this.fastify = fastify;
    this.redis = fastify?.redis || getRedisClient('cache');
    this.redisHelpers = fastify?.redisHelpers || {
      get: async (key) => {
        const value = await this.redis.get(key);
        return value ? JSON.parse(value) : null;
      },
      set: async (key, data, ttl = 3600) => {
        await this.redis.setex(key, ttl, JSON.stringify(data));
      }
    };
    this.metrics = {
      startTime: Date.now(),
      requests: 0,
      avgResponseTime: 0
    };
    
    // Start basic monitoring
    this.startPeriodicMonitoring();
  }

  /**
   * Record request metrics
   */
  recordRequest(duration) {
    this.metrics.requests++;
    this.metrics.avgResponseTime = 
      (this.metrics.avgResponseTime + duration) / 2;
  }

  /**
   * Get current system performance metrics
   */
  async getMetrics() {
    const uptime = Date.now() - this.metrics.startTime;
    const queryCache = getQueryCacheService();
    const cacheMetrics = queryCache ? queryCache.getMetrics() : { 
      hits: 0, 
      misses: 0, 
      hitRate: '0%',
      available: false
    };

    // Get Redis info if available
    let redisInfo = { available: false };
    try {
      if (this.redis) {
        const info = await this.redis.info('memory');
        redisInfo = { 
          available: true,
          memory: this.parseRedisMemory(info)
        };
      }
    } catch (error) {
      console.error('Failed to get Redis info:', error);
    }

    return {
      system: {
        uptime: this.formatUptime(uptime),
        memory: this.getMemoryUsage(),
        requests: this.metrics.requests,
        avgResponseTime: `${this.metrics.avgResponseTime.toFixed(2)}ms`
      },
      database: {
        totalQueries: queryMetrics.totalQueries,
        slowQueries: queryMetrics.slowQueries,
        errors: queryMetrics.errors,
        avgResponseTime: `${queryMetrics.avgResponseTime.toFixed(2)}ms`
      },
      cache: cacheMetrics,
      redis: redisInfo
    };
  }

  /**
   * Get memory usage
   */
  getMemoryUsage() {
    const usage = process.memoryUsage();
    return {
      rss: `${(usage.rss / 1024 / 1024).toFixed(2)} MB`,
      heapUsed: `${(usage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
      heapTotal: `${(usage.heapTotal / 1024 / 1024).toFixed(2)} MB`
    };
  }

  /**
   * Parse Redis memory info
   */
  parseRedisMemory(info) {
    const lines = info.split('\r\n');
    const memoryInfo = {};
    
    lines.forEach(line => {
      if (line.includes('used_memory_human')) {
        memoryInfo.used = line.split(':')[1];
      }
    });
    
    return memoryInfo;
  }

  /**
   * Format uptime
   */
  formatUptime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m`;
    return `${seconds}s`;
  }

  /**
   * Get slow query analysis
   */
  async getSlowQueryAnalysis() {
    if (!this.redisHelpers) return [];
    
    try {
      const slowQueries = await this.redisHelpers.get('slow_queries') || [];
      return Array.isArray(slowQueries) ? slowQueries : [];
    } catch (error) {
      console.error('Failed to get slow queries:', error);
      return [];
    }
  }

  /**
   * Simple health check
   */
  async healthCheck() {
    const health = {
      status: 'healthy',
      checks: {},
      score: 100
    };

    // Check database performance
    if (queryMetrics.avgResponseTime > 500) {
      health.checks.database = {
        status: 'warning',
        message: 'Average query response time is high'
      };
      health.score -= 20;
    } else {
      health.checks.database = { status: 'healthy' };
    }

    // Check cache if available
    const cacheService = getQueryCacheService();
    if (cacheService) {
      const cacheMetrics = cacheService.getMetrics();
      const hitRate = parseFloat(cacheMetrics.hitRate);
      if (hitRate < 50) {
        health.checks.cache = {
          status: 'warning', 
          message: 'Cache hit rate is low'
        };
        health.score -= 10;
      } else {
        health.checks.cache = { status: 'healthy' };
      }
    } else {
      health.checks.cache = { status: 'unavailable', message: 'Cache not available' };
    }

    // Check Redis
    if (this.redis) {
      try {
        const { checkRedisHealth } = await import('../database/redisService.js');
        const redisHealth = await checkRedisHealth('cache');
        health.checks.redis = redisHealth.healthy ? 
          { status: 'healthy' } : 
          { status: 'error', message: 'Redis connection failed' };
        
        if (!redisHealth.healthy) health.score -= 15;
      } catch (error) {
        health.checks.redis = { status: 'error', message: 'Redis check failed' };
        health.score -= 15;
      }
    } else {
      health.checks.redis = { status: 'unavailable', message: 'Redis not configured' };
    }

    // Set overall status
    if (health.score < 60) health.status = 'critical';
    else if (health.score < 80) health.status = 'warning';

    return health;
  }

  /**
   * Start periodic monitoring
   */
  startPeriodicMonitoring() {
    // Log metrics every 5 minutes
    setInterval(async () => {
      try {
        const metrics = await this.getMetrics();
        console.log('[PERFORMANCE]', {
          uptime: metrics.system.uptime,
          requests: metrics.system.requests,
          avgResponse: metrics.system.avgResponseTime,
          cacheHitRate: metrics.cache.hitRate,
          dbQueries: metrics.database.totalQueries
        });
        
        // Store in Redis if available
        if (this.redisHelpers) {
          await this.redisHelpers.set('performance_snapshot', {
            timestamp: new Date().toISOString(),
            ...metrics
          }, 3600); // Store for 1 hour
        }
      } catch (error) {
        console.error('[MONITORING ERROR]', error);
      }
    }, 5 * 60 * 1000); // 5 minutes

    // Health check every 2 minutes
    setInterval(async () => {
      try {
        const health = await this.healthCheck();
        if (health.status !== 'healthy') {
          console.warn('[HEALTH CHECK]', {
            status: health.status,
            score: health.score,
            issues: Object.keys(health.checks).filter(key => 
              health.checks[key].status !== 'healthy'
            )
          });
        }
      } catch (error) {
        console.error('[HEALTH CHECK ERROR]', error);
      }
    }, 2 * 60 * 1000); // 2 minutes
  }
}

// Singleton instance
const performanceMonitor = new PerformanceMonitor();

export default performanceMonitor;