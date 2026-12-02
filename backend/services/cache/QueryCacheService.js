/**
 * Simple Query Caching Service
 * Uses Redis for basic caching operations
 */

import crypto from 'crypto';
import { getRedisClient } from '../database/redisService.js';

class QueryCacheService {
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
      },
      del: async (key) => {
        await this.redis.del(key);
      }
    };
    this.metrics = {
      hits: 0,
      misses: 0,
      sets: 0,
      errors: 0
    };
    
    // Simple cache TTL configurations
    this.cacheTTL = {
      organizations: 3600,    // 1 hour
      users: 1800,           // 30 minutes
      jobs: 900,             // 15 minutes
      analytics: 600,        // 10 minutes
      default: 300           // 5 minutes
    };
  }

  /**
   * Generate simple cache key
   */
  generateCacheKey(model, operation, params = {}) {
    const paramsStr = JSON.stringify(params);
    const hash = crypto.createHash('md5').update(paramsStr).digest('hex').substring(0, 8);
    return `cache:${model}:${operation}:${hash}`;
  }

  /**
   * Get cached result
   */
  async get(model, operation, params = {}) {
    if (!this.redisHelpers) return null;
    
    try {
      const key = this.generateCacheKey(model, operation, params);
      const cached = await this.redisHelpers.get(key);
      
      if (cached) {
        this.metrics.hits++;
        return cached;
      }
      
      this.metrics.misses++;
      return null;
    } catch (error) {
      this.metrics.errors++;
      console.error('[CACHE GET ERROR]', error);
      return null;
    }
  }

  /**
   * Set cache result
   */
  async set(model, operation, params = {}, data) {
    if (!this.redisHelpers) return;
    
    try {
      const key = this.generateCacheKey(model, operation, params);
      const ttl = this.cacheTTL[model] || this.cacheTTL.default;
      
      await this.redisHelpers.set(key, data, ttl);
      this.metrics.sets++;
    } catch (error) {
      this.metrics.errors++;
      console.error('[CACHE SET ERROR]', error);
    }
  }

  /**
   * Cache with fallback to database
   */
  async cacheOrFetch(model, operation, params, fetchFn) {
    // Try cache first
    let result = await this.get(model, operation, params);
    
    if (result === null) {
      // Cache miss - fetch from database
      result = await fetchFn();
      
      // Cache the result if valid
      if (result !== null && result !== undefined) {
        await this.set(model, operation, params, result);
      }
    }
    
    return result;
  }

  /**
   * Invalidate cache for a model
   */
  async invalidate(model) {
    if (!this.redisHelpers) return;
    
    try {
      const pattern = `cache:${model}:*`;
      await this.redisHelpers.clearPattern(pattern);
      console.log(`[CACHE] Invalidated ${model} cache`);
    } catch (error) {
      console.error('[CACHE INVALIDATION ERROR]', error);
    }
  }

  /**
   * Get cache metrics
   */
  getMetrics() {
    const total = this.metrics.hits + this.metrics.misses;
    const hitRate = total > 0 ? (this.metrics.hits / total * 100).toFixed(2) : 0;
    
    return {
      ...this.metrics,
      hitRate: `${hitRate}%`,
      total,
      available: !!this.redisHelpers
    };
  }

  /**
   * Clear all cache
   */
  async clear() {
    if (!this.redisHelpers) return;
    
    try {
      await this.redisHelpers.clearPattern('cache:*');
      console.log('[CACHE] Cleared all cache entries');
    } catch (error) {
      console.error('[CACHE CLEAR ERROR]', error);
    }
  }
}

// Factory function to create QueryCacheService with Fastify instance
export function createQueryCacheService(fastify) {
  return new QueryCacheService(fastify);
}

// Singleton instance
let queryCacheService = null;

export function getQueryCacheService() {
  return queryCacheService;
}

export function initializeQueryCacheService(fastify) {
  queryCacheService = new QueryCacheService(fastify);
  return queryCacheService;
}

export default QueryCacheService;