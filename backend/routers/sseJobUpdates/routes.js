// routers/sseJobUpdates/routes.js
import { createSubscriber } from '../../lib/redis/connectionManager.js';

export default async function sseJobUpdatesRoutes(fastify, opts) {
  // SSE endpoint for job updates from Redis
  fastify.get('/jobs/:jobId/updates',
     {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership
    ]
  },
    async (request, reply) => {
    const { jobId } = request.params;
    let subscriber = null;
    let cleanedUp = false;
    let headersSent = false;
    let heartbeat = null;
    let messageHandler = null;
    
    const cleanup = async () => {
      if (cleanedUp) return;
      cleanedUp = true;
      
      console.log(`[SSE] Starting cleanup for job: ${jobId}`);
      
      if (heartbeat) {
        clearInterval(heartbeat);
        heartbeat = null;
      }
      
      // Remove message handler
      if (subscriber && messageHandler) {
        subscriber.removeListener('message', messageHandler);
        messageHandler = null;
      }
      
      // Unsubscribe and close subscriber
      if (subscriber) {
        try {
          const channel = `job-updates:${jobId}`;
          await subscriber.unsubscribe(channel);
          await subscriber.quit();
        } catch (err) {
          console.error(`[SSE] Error during cleanup:`, err);
        }
        subscriber = null;
      }
      
      console.log(`[SSE] Cleanup complete for job: ${jobId}`);
    };
    
    try {
      // Create subscriber using connection manager
      subscriber = createSubscriber();
      const channel = `job-updates:${jobId}`;

      // Set SSE headers only once
      if (!headersSent && !reply.sent) {
        reply.raw.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true'
        });
        headersSent = true;
      }

      // Subscribe to the Redis channel for this job
      await subscriber.subscribe(channel);
      console.log(`[SSE] Subscribed to Redis channel: ${channel}`);

      // Send updates to the client as they arrive
      messageHandler = (chan, message) => {
        if (cleanedUp || !headersSent) return; // Prevent operations after cleanup or before headers
        
        console.log(`[SSE] Redis message received: channel=${chan}, message=${message}`);
        if (chan === channel) {
          console.log(`[SSE] Forwarding job update to SSE client:`, message);
          try {
            if (reply.raw.writable) {
              reply.raw.write(`event: jobUpdate\n`);
              reply.raw.write(`data: ${message}\n\n`);
            }
          } catch (writeError) {
            console.error('[SSE] Error writing to client:', writeError);
            cleanup();
          }
        }
      };
      
      subscriber.on('message', messageHandler);

      // Heartbeat to keep connection alive and debug
      heartbeat = setInterval(() => {
        if (cleanedUp || !headersSent) return;
        
        try {
          if (reply.raw.writable) {
            reply.raw.write(`event: ping\n`);
            reply.raw.write(`data: {\"time\":\"${new Date().toISOString()}\"}\n\n`);
          }
        } catch (writeError) {
          console.error('[SSE] Error writing heartbeat:', writeError);
          cleanup();
        }
      }, 10000);

      // Handle client disconnect
      request.raw.on('close', cleanup);
      request.raw.on('error', cleanup);
      reply.raw.on('error', cleanup);
      
      // Send initial connection confirmation
      if (reply.raw.writable && headersSent) {
        reply.raw.write(`event: connected\n`);
        reply.raw.write(`data: {\"jobId\":\"${jobId}\",\"message\":\"SSE connection established\"}\n\n`);
      }
      
      // Important: Don't call reply.send() for SSE connections
      // The connection should stay open until the client disconnects
      
    } catch (error) {
      console.error('[SSE] Error setting up SSE connection:', error);
      
      cleanup();
      
      // Only send error response if headers haven't been sent yet
      if (!headersSent && !reply.sent) {
        try {
          reply.code(500).send({ error: 'Failed to establish SSE connection', details: error.message });
        } catch (sendError) {
          console.error('[SSE] Error sending error response:', sendError);
        }
      }
    }
  });

  // Admin endpoint to monitor SSE connections (removed - old connection manager)
  // Stats tracking would need to be implemented in new notificationManager if needed
}
