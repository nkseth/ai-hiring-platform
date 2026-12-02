/**
 * Unified Redis Connection Pool Manager
 * Small connection pool per process - handles concurrent operations efficiently
 * 
 * Supports:
 * - Redis (ioredis)
 * - Valkey (ioredis - protocol compatible)
 * - Easy library swap if needed
 * 
 * Architecture:
 * - Queue connection: For adding jobs (API server)
 * - Worker connection: For processing jobs (worker processes)
 * - Pub/sub connection: For publishing notifications
 * - Subscribers: Created on-demand for SSE (auto-cleanup)
 */

import Redis from 'ioredis';

// Base configuration - works for both Redis and Valkey
const getRedisConfig = () => ({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  
  // Connection pool settings
  maxRetriesPerRequest: null,  // Required for BullMQ
  enableOfflineQueue: true,    // Queue commands when reconnecting
  
  // Retry strategy - aggressive but not infinite
  retryStrategy: (times) => {
    if (times > 50) {
      console.error('[REDIS] Max retry attempts (50) reached, stopping');
      return null; // Stop retrying
    }
    const delay = Math.min(times * 500, 5000); // Max 5s delay
    if (times % 10 === 0) {
      console.log(`[REDIS] Reconnect attempt ${times}, delay ${delay}ms`);
    }
    return delay;
  },
  
  // Connection timeouts (match .env settings)
  connectTimeout: parseInt(process.env.REDIS_CONNECT_TIMEOUT_MS || '10000'),
  commandTimeout: parseInt(process.env.REDIS_COMMAND_TIMEOUT_MS || '60000'),
  lazyConnect: false,
  enableReadyCheck: false,
  keepAlive: 30000,
  
  // TLS for DigitalOcean Valkey/Redis
  tls: process.env.REDIS_TLS === 'true' ? {
    rejectUnauthorized: process.env.REDIS_TLS_REJECT_UNAUTHORIZED !== 'false'
  } : undefined
});

class RedisConnectionPool {
  constructor() {
    this.pool = {
      queue: null,      // For BullMQ queues (adding jobs)
      worker: null,     // For BullMQ workers (processing jobs)
      pubsub: null,     // For publishing notifications
      cache: null,      // For general caching (replaces old redisService cache)
      sessions: null,   // For user sessions (replaces old redisService sessions)
    };
    this.health = {
      queue: null,
      worker: null,
      pubsub: null,
      cache: null,
      sessions: null
    };
    this.subscribers = new Set(); // Track active subscribers for cleanup
  }

  /**
   * Get connection for specific purpose
   * Creates connection on first use (lazy initialization)
   */
  getConnection(type = 'queue') {
    if (!this.pool[type]) {
      const config = getRedisConfig();
      this.pool[type] = new Redis(config);
      
      this.pool[type].on('connect', () => {
        console.log(`[REDIS:${type.toUpperCase()}] Connected to ${config.host}:${config.port}`);
        this.health[type] = true;
      });

      this.pool[type].on('ready', () => {
        console.log(`[REDIS:${type.toUpperCase()}] Ready for operations`);
        this.health[type] = true;
      });

      this.pool[type].on('error', (err) => {
        console.error(`[REDIS:${type.toUpperCase()}] Error:`, err.message);
        this.health[type] = false;
      });

      this.pool[type].on('close', () => {
        console.log(`[REDIS:${type.toUpperCase()}] Connection closed`);
        this.health[type] = false;
      });

      this.pool[type].on('reconnecting', (delay) => {
        console.log(`[REDIS:${type.toUpperCase()}] Reconnecting in ${delay}ms...`);
      });
    }

    return this.pool[type];
  }

  /**
   * Get queue connection (for adding jobs from API server)
   */
  getQueueConnection() {
    return this.getConnection('queue');
  }

  /**
   * Get worker connection (for processing jobs in workers)
   */
  getWorkerConnection() {
    return this.getConnection('worker');
  }

  /**
   * Get pub/sub connection (for publishing notifications)
   */
  getPubSubConnection() {
    return this.getConnection('pubsub');
  }

  /**
   * Get cache connection (for general app caching)
   * Replaces old redisService getRedisClient('cache')
   */
  getCacheConnection() {
    return this.getConnection('cache');
  }

  /**
   * Get sessions connection (for user sessions and rate limiting)
   * Replaces old redisService getRedisClient('sessions')
   */
  getSessionsConnection() {
    return this.getConnection('sessions');
  }

  /**
   * Create new subscriber (SSE needs its own connection)
   * Each SSE client gets a dedicated subscriber
   */
  createSubscriber() {
    const config = getRedisConfig();
    const subscriber = new Redis(config);
    
    subscriber.on('connect', () => {
      console.log('[REDIS:SUBSCRIBER] New subscriber connected');
    });
    
    subscriber.on('error', (err) => {
      console.error('[REDIS:SUBSCRIBER] Error:', err.message);
    });

    subscriber.on('close', () => {
      console.log('[REDIS:SUBSCRIBER] Subscriber closed');
      this.subscribers.delete(subscriber);
    });
    
    // Track for cleanup
    this.subscribers.add(subscriber);
    
    return subscriber;
  }

  /**
   * Health check - ping any active connection
   */
  async checkHealth() {
    try {
      // Try to ping the queue connection (most commonly used)
      const conn = this.pool.queue || this.pool.worker || this.pool.pubsub;
      const connType = Object.entries(this.pool).find(([, value]) => value === conn)?.[0] || 'queue';
      
      if (!conn) {
        // No connections yet, create queue connection and test
        const testConn = this.getQueueConnection();
        await testConn.ping();
        this.health.queue = true;
      } else {
        await conn.ping();
        this.health[connType] = true;
      }
      
      return true;
    } catch (error) {
      console.error('[REDIS] Health check failed:', error.message);
      const conn = this.pool.queue || this.pool.worker || this.pool.pubsub;
      const connType = Object.entries(this.pool).find(([, value]) => value === conn)?.[0];
      if (connType) {
        this.health[connType] = false;
      }
      return false;
    }
  }

  /**
   * Get detailed status of all connections
   */
  getStatus() {
    const activeTypes = Object.keys(this.pool).filter((type) => this.pool[type]);
    const healthy = activeTypes.length > 0 && activeTypes.every((type) => this.health[type] !== false);
    const status = {
      healthy,
      connections: {
        queue: this.pool.queue ? this.pool.queue.status : 'not created',
        worker: this.pool.worker ? this.pool.worker.status : 'not created',
        pubsub: this.pool.pubsub ? this.pool.pubsub.status : 'not created',
        cache: this.pool.cache ? this.pool.cache.status : 'not created',
        sessions: this.pool.sessions ? this.pool.sessions.status : 'not created',
      },
      health: { ...this.health },
      activeSubscribers: this.subscribers.size,
      config: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT,
        tls: process.env.REDIS_TLS === 'true'
      }
    };
    
    return status;
  }

  /**
   * Graceful shutdown - close all connections
   */
  async closeAll() {
    console.log('[REDIS] Starting graceful shutdown...');
    
    // Close all subscribers first
    const subscriberClosePromises = Array.from(this.subscribers).map(async (sub) => {
      try {
        await sub.quit();
      } catch (err) {
        console.error('[REDIS:SUBSCRIBER] Error closing:', err.message);
      }
    });
    await Promise.all(subscriberClosePromises);
    this.subscribers.clear();
    
    // Close pool connections
    const closePromises = Object.entries(this.pool)
      .filter(([_, conn]) => conn !== null)
      .map(async ([type, conn]) => {
        try {
          await conn.quit();
          console.log(`[REDIS:${type.toUpperCase()}] Connection closed`);
        } catch (err) {
          console.error(`[REDIS:${type.toUpperCase()}] Error closing:`, err.message);
        }
      });
    
    await Promise.all(closePromises);
    
    // Reset pool
    this.pool = { queue: null, worker: null, pubsub: null, cache: null, sessions: null };
    this.health = { queue: null, worker: null, pubsub: null, cache: null, sessions: null };
    
    console.log('[REDIS] Graceful shutdown complete');
  }
}

// Singleton pool instance
const pool = new RedisConnectionPool();

// Export simple interface
export const getQueueConnection = () => pool.getQueueConnection();
export const getWorkerConnection = () => pool.getWorkerConnection();
export const getPubSubConnection = () => pool.getPubSubConnection();
export const getCacheConnection = () => pool.getCacheConnection();
export const getSessionsConnection = () => pool.getSessionsConnection();
export const createSubscriber = () => pool.createSubscriber();
export const checkRedisHealth = () => pool.checkHealth();
export const getRedisStatus = () => pool.getStatus();
export const closeAllConnections = () => pool.closeAll();
export const isRedisHealthy = () => {
  const activeTypes = Object.keys(pool.pool).filter((type) => pool.pool[type]);
  return activeTypes.length > 0 && activeTypes.every((type) => pool.health[type] !== false);
};

// Export pool for advanced usage
export default pool;
