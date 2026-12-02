
/**
 * Prisma Fastify Plugin
 * Based on Prisma official best practices and Fastify plugin patterns
 * https://www.prisma.io/fastify
 */

import fp from 'fastify-plugin';
import prisma from '../lib/prisma.js';

let queryMetrics = {
  totalQueries: 0,
  slowQueries: 0,
  errors: 0,
  avgResponseTime: 0,
  slowQueryThreshold: 1000 // 1 second
};

async function prismaPlugin(fastify, options) {
  try {
    // Connect to the database
    await prisma.$connect();
    
    // Make Prisma available through the fastify instance
    fastify.decorate('prisma', prisma);
    
    // Add query metrics collection
    if (process.env.NODE_ENV === 'development') {
      prisma.$on('query', (e) => {
        queryMetrics.totalQueries++;
        const duration = parseFloat(e.duration);
        
        // Update average response time
        queryMetrics.avgResponseTime = 
          (queryMetrics.avgResponseTime * (queryMetrics.totalQueries - 1) + duration) / queryMetrics.totalQueries;
        
        // Track slow queries
        if (duration > queryMetrics.slowQueryThreshold) {
          queryMetrics.slowQueries++;
          
          const slowQuery = {
            query: e.query,
            duration,
            timestamp: new Date(e.timestamp),
            params: e.params
          };
          
          fastify.log.warn('Slow query detected:', {
            query: e.query.substring(0, 100) + '...',
            duration: `${duration}ms`,
            params: e.params
          });
        }
      });
      
      prisma.$on('error', (e) => {
        queryMetrics.errors++;
        fastify.log.error('Prisma error:', e);
      });
    }
    
    // Add health check decorator
    fastify.decorate('checkPrismaHealth', async () => {
      try {
        await prisma.$queryRaw`SELECT 1`;
        return {
          status: 'healthy',
          database: 'connected',
          metrics: queryMetrics
        };
      } catch (error) {
        return {
          status: 'unhealthy',
          database: 'disconnected',
          error: error.message,
          metrics: queryMetrics
        };
      }
    });
    
    // Log successful connection
    fastify.log.info('✅ Prisma connected successfully with connection pooling');
    
    // Close Prisma when Fastify closes
    fastify.addHook('onClose', async (instance) => {
      await instance.prisma.$disconnect();
      fastify.log.info('Prisma disconnected');
    });
    
  } catch (error) {
    fastify.log.error('Failed to connect to Prisma:', error);
    throw error;
  }
}

// Export query metrics for monitoring
export { queryMetrics };

export default fp(prismaPlugin, {
  name: 'prisma'
});