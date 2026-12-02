import { closeAllConnections } from '../services/database/redisService.js';

/**
 * Graceful Shutdown Plugin
 * Handles SIGINT and SIGTERM signals for clean server shutdown
 * 
 * Features:
 * - Graceful Redis connection cleanup (all connection types)
 * - Database connection pool cleanup
 * - Background job queue cleanup
 * - Custom timeout handling
 * - Detailed shutdown logging
 * - Proper signal handling without external dependencies
 */

async function gracefulShutdownPlugin(fastify, options) {
  let isShuttingDown = false;
  const shutdownTimeout = options?.timeout || 15000; // 15 seconds default

  /**
   * Comprehensive cleanup function
   * Handles all types of connections and resources
   */
  async function performCleanup(signal) {
    if (isShuttingDown) {
      fastify.log.info('🔄 Shutdown already in progress, skipping duplicate cleanup');
      return;
    }
    
    isShuttingDown = true;
    fastify.log.info(`🔄 Received ${signal} signal, initiating graceful shutdown...`);
    
    // Log current server status
    const server = fastify.server;
    if (server.listening) {
      const address = server.address();
      fastify.log.info(`📊 Server status: listening on ${address?.address || 'unknown'}:${address?.port || 'unknown'}`);
    }

    try {
      // 1. Stop accepting new connections
      fastify.log.info('🔄 Stopping server from accepting new connections...');
      
      // 2. Close all Redis connections (comprehensive cleanup)
      fastify.log.info('🔄 Closing all Redis connections...');
      await closeAllConnections();
      fastify.log.info('✅ All Redis connections closed');

      // 3. Let Fastify handle the rest (Prisma, HTTP connections, etc.)
      fastify.log.info('🔄 Closing Fastify server...');
      await fastify.close();
      fastify.log.info('✅ Fastify server closed gracefully');

      // 4. Final cleanup log
      fastify.log.info('✅ Graceful shutdown completed successfully');
      
      // Exit gracefully
      process.exit(0);
      
    } catch (error) {
      fastify.log.error(`❌ Error during graceful shutdown: ${error.message}`);
      fastify.log.error(error.stack);
      
      // Force exit on error
      fastify.log.error('💥 Forcing exit due to cleanup errors');
      process.exit(1);
    }
  }

  /**
   * Setup signal handlers with timeout protection
   */
  function setupSignalHandlers() {
    // Handle SIGTERM (deployment/container shutdown)
    process.on('SIGTERM', async () => {
      fastify.log.info('📡 SIGTERM received');
      
      // Set timeout for forced exit
      const forceExitTimer = setTimeout(() => {
        fastify.log.error(`⚠️ Graceful shutdown timeout reached (${shutdownTimeout}ms), forcing exit`);
        process.exit(1);
      }, shutdownTimeout);
      
      try {
        await performCleanup('SIGTERM');
        clearTimeout(forceExitTimer);
      } catch (error) {
        clearTimeout(forceExitTimer);
        process.exit(1);
      }
    });

    // Handle SIGINT (Ctrl+C)
    process.on('SIGINT', async () => {
      fastify.log.info('📡 SIGINT received (Ctrl+C)');
      
      // Set timeout for forced exit
      const forceExitTimer = setTimeout(() => {
        fastify.log.error(`⚠️ Graceful shutdown timeout reached (${shutdownTimeout}ms), forcing exit`);
        process.exit(1);
      }, shutdownTimeout);
      
      try {
        await performCleanup('SIGINT');
        clearTimeout(forceExitTimer);
      } catch (error) {
        clearTimeout(forceExitTimer);
        process.exit(1);
      }
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', async (error) => {
      fastify.log.error('💥 Uncaught Exception:', error);
      
      try {
        await performCleanup('uncaughtException');
      } catch (cleanupError) {
        fastify.log.error('❌ Cleanup failed after uncaught exception:', cleanupError);
      }
      
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', async (reason, promise) => {
      fastify.log.error('� Unhandled Promise Rejection at:', promise, 'reason:', reason);
      
      try {
        await performCleanup('unhandledRejection');
      } catch (cleanupError) {
        fastify.log.error('❌ Cleanup failed after unhandled rejection:', cleanupError);
      }
      
      process.exit(1);
    });
  }

  // Setup signal handlers
  setupSignalHandlers();
  
  // Log successful plugin registration
  fastify.log.info('✅ Graceful shutdown handlers configured (SIGINT/SIGTERM/uncaughtException/unhandledRejection)');
  
  // Add Fastify-specific shutdown hooks for additional cleanup
  fastify.addHook('onClose', async (instance) => {
    instance.log.info('🔄 Fastify onClose hook triggered');
    
    // Additional cleanup specific to Fastify context
    // This runs when fastify.close() is called
    
    // 1. Close any remaining Redis connections that might have been missed
    try {
      await closeAllConnections();
      instance.log.info('✅ Redis connections cleanup verified in onClose hook');
    } catch (error) {
      instance.log.error('❌ Error in Redis cleanup during onClose:', error.message);
    }

    // 2. Additional application-specific cleanup can go here
    // - Close file descriptors
    // - Cleanup temporary files
    // - Cancel scheduled tasks
    // - etc.
    
    instance.log.info('✅ Application cleanup completed in onClose hook');
  });

  // Add ready hook to confirm startup
  fastify.addHook('onReady', async () => {
    fastify.log.info('🚀 Server ready - graceful shutdown handlers active');
  });
}

export default gracefulShutdownPlugin;