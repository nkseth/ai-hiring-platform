import crypto from 'crypto';
import { elevenLabsWebhookSchema, callInitializeSchema } from './conversationSchemas.js';
import { initializeCallForCandidate } from '../../services/scheduling/callInitiationService.js';
import { processElevenLabsWebhookEvent } from '../../services/screening/elevenLabsWebhookProcessor.js';

export default async function conversationWebhookRouter(fastify, opts) {
  // Load secrets from env
  const WEBHOOK_SECRET = process.env.ELEVENLABS_WEBHOOK_SECRET;
  const XI_API_KEY = process.env.ELEVENLABS_API_KEY;

  if (!WEBHOOK_SECRET) {
    throw new Error('ELEVENLABS_WEBHOOK_SECRET environment variable is required');
  }

  // Configure fastify to handle raw body for webhooks - this must be done before any routes
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    request.rawBody = body;
    try {
      const json = JSON.parse(body);
      done(null, json);
    } catch (err) {
      done(err, undefined);
    }
  });

  fastify.post('/webhook/elevenlabs', {
    schema: elevenLabsWebhookSchema
  }, async (request, reply) => {
    // Log receipt of webhook for auditing
    console.log('[WEBHOOK][elevenlabs] Received webhook', {
      ip: request.ip || request.raw?.socket?.remoteAddress || 'unknown',
      route: request.url,
      headers: Object.keys(request.headers)
    });

    // Verify ElevenLabs signature
    const elevenLabsSignature = request.headers['elevenlabs-signature'];
    if (!elevenLabsSignature) {
      console.warn('[WEBHOOK][elevenlabs] Missing ElevenLabs-Signature header', { headers: Object.keys(request.headers) });
      return reply.status(401).send('Missing signature header');
    }

    const headers = elevenLabsSignature.split(',');
    const timestampHeader = headers.find((e) => e.startsWith('t='));
    const signatureHeader = headers.find((e) => e.startsWith('v0='));

    if (!timestampHeader || !signatureHeader) {
      console.warn('[WEBHOOK][elevenlabs] Invalid signature format', { elevenLabsSignature });
      return reply.status(401).send('Invalid signature format');
    }

    const timestamp = timestampHeader.substring(2);
    const signature = signatureHeader;

    const reqTimestamp = timestamp * 1000;
    const tolerance = Date.now() - 30 * 60 * 1000;
    if (reqTimestamp < tolerance) {
      console.warn('[WEBHOOK][elevenlabs] Stale webhook request - timestamp too old', { timestamp });
      return reply.status(403).send('Request expired');
    } else {
      const message = `${timestamp}.${request.rawBody}`;
      const digest = 'v0=' + crypto.createHmac('sha256', WEBHOOK_SECRET).update(message).digest('hex');
      const sigBuf = Buffer.from(signature);
      const digestBuf = Buffer.from(digest);
      if (sigBuf.length !== digestBuf.length || !crypto.timingSafeEqual(sigBuf, digestBuf)) {
        // Never log the expected digest: it is a valid signature for whatever body was sent.
        console.error('[WEBHOOK][elevenlabs] Signature mismatch');
        return reply.status(401).send('Request unauthorized');
      }
      console.debug('[WEBHOOK][elevenlabs] Signature verified');
    }
    try {
      const data = request.body;
      const { statusCode, body } = await processElevenLabsWebhookEvent(fastify.prisma, data);
      return reply.status(statusCode).send(body);
    } catch (error) {
      console.error('Error processing webhook:', error);
      return reply.code(500).send({
        success: false,
        message: 'Error processing webhook',
        error: error.message
      });
    }
  });

  // Call initialization endpoint with timezone-aware scheduling
  fastify.post('/:candidateId/calls/initialize', {
    preValidation: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const candidateId = request.params.candidateId;
      
      if (!candidateId || isNaN(Number(candidateId))) {
        return reply.code(400).send({
          success: false,
          message: 'Invalid candidate ID provided'
        });
      }

      // Use the enhanced timezone-aware call initiation service
      const options = {};

      // Check for forceImmediate parameter in request body
      if (request.body?.forceImmediate === true) {
        options.forceImmediate = true;
        console.log(`[CALL INIT] Force immediate call requested for candidate ${candidateId}`);
      }

      const result = await initializeCallForCandidate(Number(candidateId), fastify.prisma, options);

        return reply.send({
          success: true,
          elevenLabs: null,
          call: {
            status: 'scheduled',
            immediate: false,
            scheduledFor: result.scheduling.scheduledFor,
            timezone: result.scheduling.timezone
          },
          attemptId: result.attemptId,
          scheduling: result.scheduling,
          message: `Call scheduled for ${result.scheduling.scheduledFor} (${result.scheduling.timezone}) - ${result.scheduling.reason}`
        });
      
    } catch (error) {
      console.error('Call initialization error:', error);
      
      // Handle specific error types
      // Phone problems are a bad request, not a missing resource — check them first.
      if (error.message.toLowerCase().includes('phone number')) {
        return reply.code(400).send({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('not found')) {
        return reply.code(404).send({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('No in-process screening stage') || error.message.includes('already being scheduled')) {
        return reply.code(409).send({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('ElevenLabs')) {
        return reply.code(502).send({
          success: false,
          message: 'Failed to initialize call with ElevenLabs',
          error: error.message
        });
      }

      return reply.code(500).send({
        success: false,
        message: 'Failed to initialize call',
        error: error.message
      });
    }
  });
}



