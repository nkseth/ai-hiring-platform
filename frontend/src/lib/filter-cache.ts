/**
 * Filter Cache Utility
 * 
 * This utility provides localStorage-based caching for table filters
 * with automatic serialization/deserialization and TTL support.
 */

interface CacheOptions {
  ttl?: number; // Time to live in milliseconds
  namespace?: string; // Namespace prefix for cache keys
}

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl?: number;
}

class FilterCache {
  private namespace: string;
  private ttl: number;

  constructor(options: CacheOptions = {}) {
    this.namespace = options.namespace || 'filter_cache';
    this.ttl = options.ttl || 1000 * 60 * 60 * 24; // Default: 24 hours
  }

  /**
   * Generate cache key with namespace
   */
  private getKey(key: string): string {
    return `${this.namespace}:${key}`;
  }

  /**
   * Check if cache entry is expired
   */
  private isExpired(entry: CacheEntry<any>): boolean {
    if (!entry.ttl) return false;
    return Date.now() - entry.timestamp > entry.ttl;
  }

  /**
   * Get item from cache
   */
  get<T>(key: string): T | null {
    if (typeof window === 'undefined') return null;

    try {
      const cacheKey = this.getKey(key);
      const item = localStorage.getItem(cacheKey);

      if (!item) return null;

      const entry: CacheEntry<T> = JSON.parse(item);

      if (this.isExpired(entry)) {
        this.remove(key);
        return null;
      }

      return entry.data;
    } catch {
      return null;
    }
  }

  /**
   * Set item in cache
   */
  set<T>(key: string, data: T, ttl?: number): void {
    if (typeof window === 'undefined') return;

    try {
      const cacheKey = this.getKey(key);
      const entry: CacheEntry<T> = {
        data,
        timestamp: Date.now(),
        ttl: ttl || this.ttl
      };

      localStorage.setItem(cacheKey, JSON.stringify(entry));
    } catch {
      // Ignore cache write errors
    }
  }

  /**
   * Remove item from cache
   */
  remove(key: string): void {
    if (typeof window === 'undefined') return;

    try {
      const cacheKey = this.getKey(key);
      localStorage.removeItem(cacheKey);
    } catch {
      // Ignore cache removal errors
    }
  }

  /**
   * Clear all cache entries for this namespace
   */
  clear(): void {
    if (typeof window === 'undefined') return;

    try {
      const keys = Object.keys(localStorage);
      const prefix = `${this.namespace}:`;

      keys.forEach((key) => {
        if (key.startsWith(prefix)) {
          localStorage.removeItem(key);
        }
      });
    } catch {
      // Ignore cache clear errors
    }
  }

  /**
   * Get all cache keys for this namespace
   */
  keys(): string[] {
    if (typeof window === 'undefined') return [];

    try {
      const keys = Object.keys(localStorage);
      const prefix = `${this.namespace}:`;

      return keys
        .filter((key) => key.startsWith(prefix))
        .map((key) => key.replace(prefix, ''));
    } catch {
      return [];
    }
  }
}

/**
 * Create a filter cache instance for candidates
 */
export const candidatesFilterCache = new FilterCache({
  namespace: 'candidates_filters',
  ttl: 1000 * 60 * 60 * 24 // 24 hours
});

/**
 * Create a generic filter cache factory
 */
export function createFilterCache(namespace: string, ttl?: number): FilterCache {
  return new FilterCache({ namespace, ttl });
}

export default FilterCache;
