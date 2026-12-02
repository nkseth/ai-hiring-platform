import crypto from 'crypto';
import { processCodexWebhookEvent } from '../../services/assessment/codexWebhookProcessor.js';

export default async function assessmentWebhookRouter(fastify, opts) {
  // Capture raw body for signature verification (same pattern as ElevenLabs/Recall).
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    request.rawBody = body;
    try {
      const json = JSON.parse(body);
      done(null, json);
    } catch (err) {
      done(err, undefined);
    }
  });

  fastify.post("/webhook/codex", {}, async (request, reply) => {
    // Signature verification only enforced if CODEX_WEBHOOK_SECRET is configured —
    // Codex's platform may not support outbound signing today; this activates the
    // moment the secret is set, with no further code changes needed.
    const webhookSecret = process.env.CODEX_WEBHOOK_SECRET;
    if (webhookSecret) {
      const signature = request.headers['x-codex-signature'];
      const expected = crypto.createHmac('sha256', webhookSecret).update(request.rawBody).digest('hex');
      const isValid = typeof signature === 'string' &&
        signature.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expected, 'utf8'));

      if (!isValid) {
        fastify.log.warn('[WEBHOOK][codex] Signature verification failed');
        return reply.status(401).send({ success: false, message: 'Unauthorized: invalid webhook signature' });
      }
    }

    try {
      fastify.log.info("Received webhook data:", request.body);
      const { statusCode, body } = await processCodexWebhookEvent(fastify.prisma, request.body);
      return reply.status(statusCode).send(body);
    } catch (error) {
      fastify.log.error("Error processing webhook:", error);
      return reply.code(500).send({
        success: false,
        error: "Internal server error",
        message: error.message
      });
    }
  });
}
