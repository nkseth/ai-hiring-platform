/**
 * Cache Service
 * Generic caching layer with Redis backend
 */

import { getRedisClient } from '../database/redisService.js';
import { getLogger } from '../logging/logger.js';

const logger = getLogger('cache', 'cacheService');

export class CacheService {
  constructor() {
    this.redis = getRedisClient('cache');
    this.metrics = {
      hits: 0,
      misses: 0,
      errors: 0,
      sets: 0,
      deletes: 0,
    };
  }

  /**
   * Get value from cache, fetch from source on miss
   * @param {string} key - Cache key
   * @param {Function} fetchFn - Function to fetch data on cache miss
   * @param {number} ttl - Time to live in seconds
   * @returns {Promise<any>} - Cached or fetched data
   */
  async get(key, fetchFn, ttl) {
    try {
      // Try cache first
      const cached = await this.redis.get(key);
      
      if (cached) {
        this.metrics.hits++;
        logger.debug({ key, hit: true }, 'Cache hit');
        return JSON.parse(cached);
      }

      // Cache miss - fetch from source
      this.metrics.misses++;
      logger.debug({ key, hit: false }, 'Cache miss');
      
      const data = await fetchFn();
      
      // Store in cache if data exists
      if (data !== null && data !== undefined) {
        await this.set(key, data, ttl);
      }
      
      return data;
    } catch (error) {
      this.metrics.errors++;
      logger.error({ err: error, key }, 'Cache get operation failed');
      
      // Fallback to direct fetch on cache error
      try {
        return await fetchFn();
      } catch (fetchError) {
        logger.error({ err: fetchError, key }, 'Fetch function failed');
        throw fetchError;
      }
    }
  }

  /**
   * Set value in cache
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in seconds
   */
  async set(key, value, ttl) {
    try {
      const serialized = JSON.stringify(value);
      await this.redis.setex(key, ttl, serialized);
      this.metrics.sets++;
      logger.debug({ key, ttl }, 'Cache set');
    } catch (error) {
      this.metrics.errors++;
      logger.error({ err: error, key }, 'Cache set operation failed');
    }
  }

  /**
   * Get value from cache only (no fetch)
   * @param {string} key - Cache key
   * @returns {Promise<any|null>} - Cached value or null
   */
  async getOnly(key) {
    try {
      const cached = await this.redis.get(key);
      if (cached) {
        this.metrics.hits++;
        return JSON.parse(cached);
      }
      this.metrics.misses++;
      return null;
    } catch (error) {
      this.metrics.errors++;
      logger.error({ err: error, key }, 'Cache getOnly operation failed');
      return null;
    }
  }

  /**
   * Invalidate (delete) a cache key
   * @param {string} key - Cache key to delete
   */
  async invalidate(key) {
    try {
      const result = await this.redis.del(key);
      this.metrics.deletes++;
      logger.debug({ key, deleted: result }, 'Cache invalidated');
      return result > 0;
    } catch (error) {
      this.metrics.errors++;
      logger.error({ err: error, key }, 'Cache invalidation failed');
      return false;
    }
  }

  /**
   * Invalidate all keys matching a pattern
   * @param {string} pattern - Pattern to match (e.g., 'job:*')
   */
  async invalidatePattern(pattern) {
    try {
      const keys = await this.redis.keys(pattern);
      
      if (keys.length === 0) {
        logger.debug({ pattern }, 'No keys found matching pattern');
        return 0;
      }

      const result = await this.redis.del(...keys);
      this.metrics.deletes += keys.length;
      logger.debug({ pattern, count: keys.length }, 'Cache pattern invalidated');
      return result;
    } catch (error) {
      this.metrics.errors++;
      logger.error({ err: error, pattern }, 'Cache pattern invalidation failed');
      return 0;
    }
  }

  /**
   * Get multiple keys at once
   * @param {string[]} keys - Array of cache keys
   * @returns {Promise<Object>} - Map of key -> value
   */
  async mget(keys) {
    try {
      const values = await this.redis.mget(...keys);
      const result = {};
      
      keys.forEach((key, index) => {
        if (values[index]) {
          this.metrics.hits++;
          result[key] = JSON.parse(values[index]);
        } else {
          this.metrics.misses++;
        }
      });

      return result;
    } catch (error) {
      this.metrics.errors++;
      logger.error({ err: error, keys }, 'Cache mget operation failed');
      return {};
    }
  }

  /**
   * Set multiple keys at once
   * @param {Object} keyValuePairs - Map of key -> value
   * @param {number} ttl - Time to live in seconds
   */
  async mset(keyValuePairs, ttl) {
    try {
      const pipeline = this.redis.pipeline();
      
      Object.entries(keyValuePairs).forEach(([key, value]) => {
        const serialized = JSON.stringify(value);
        pipeline.setex(key, ttl, serialized);
      });

      await pipeline.exec();
      this.metrics.sets += Object.keys(keyValuePairs).length;
      logger.debug({ count: Object.keys(keyValuePairs).length, ttl }, 'Cache mset completed');
    } catch (error) {
      this.metrics.errors++;
      logger.error({ err: error }, 'Cache mset operation failed');
    }
  }

  /**
   * Check if key exists in cache
   * @param {string} key - Cache key
   * @returns {Promise<boolean>}
   */
  async exists(key) {
    try {
      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      logger.error({ err: error, key }, 'Cache exists check failed');
      return false;
    }
  }

  /**
   * Get cache metrics
   * @returns {Object} - Cache statistics
   */
  getMetrics() {
    const total = this.metrics.hits + this.metrics.misses;
    const hitRate = total > 0 ? (this.metrics.hits / total * 100).toFixed(2) : 0;

    return {
      ...this.metrics,
      hitRate: `${hitRate}%`,
      total
    };
  }

  /**
   * Reset cache metrics
   */
  resetMetrics() {
    this.metrics = {
      hits: 0,
      misses: 0,
      errors: 0,
      sets: 0,
      deletes: 0,
    };
    logger.info('Cache metrics reset');
  }

  /**
   * Clear all cache (dangerous - use with caution)
   */
  async clearAll() {
    try {
      await this.redis.flushdb();
      logger.warn('Cache cleared - all keys deleted');
    } catch (error) {
      logger.error({ err: error }, 'Failed to clear cache');
    }
  }
}

// Export singleton instance
export const cacheService = new CacheService();
