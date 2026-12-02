import {
  successResponse,
  badRequestError,
  notFoundError,
  internalServerError
} from '../../services/utils/responseHandler.js';
import {
  listAgents,
  listVoices,
  getAgent,
  updateAgent,
  createAgent,
  createScreeningAgentPack,
  getFormOptions
} from '../../services/elevenlabs/agentConfigService.js';

function sendServiceError(reply, err, fallback) {
  if (err.statusCode === 400) return badRequestError(reply, err.message);
  if (err.statusCode === 404) return notFoundError(reply, err.message);
  return internalServerError(reply, err.message || fallback);
}

export default async function elevenlabsAgentRoutes(fastify) {
  const adminOnly = { preValidation: [fastify.authenticate, fastify.checkAdmin] };

  fastify.get('/elevenlabs-agents/options', adminOnly, async (_request, reply) => {
    return successResponse(reply, {
      data: getFormOptions(),
      message: 'ElevenLabs agent form options'
    });
  });

  fastify.get('/elevenlabs-agents/voices', adminOnly, async (_request, reply) => {
    try {
      const voices = await listVoices();
      return successResponse(reply, { data: voices, message: 'Voices retrieved' });
    } catch (err) {
      fastify.log.error(err, 'Failed to list ElevenLabs voices');
      return sendServiceError(reply, err, 'Failed to list voices');
    }
  });

  fastify.get('/elevenlabs-agents', adminOnly, async (_request, reply) => {
    try {
      const agents = await listAgents({ prisma: fastify.prisma });
      return successResponse(reply, { data: agents, message: 'Agents retrieved' });
    } catch (err) {
      fastify.log.error(err, 'Failed to list ElevenLabs agents');
      return sendServiceError(reply, err, 'Failed to list agents');
    }
  });

  fastify.post('/elevenlabs-agents', adminOnly, async (request, reply) => {
    const { form } = request.body || {};
    if (!form || typeof form !== 'object') {
      return badRequestError(reply, 'form is required');
    }
    try {
      const created = await createAgent(form, {
        prisma: fastify.prisma,
        mappingId: request.body?.mappingId
      });
      return successResponse(reply, { data: created, message: 'Agent created' }, 201);
    } catch (err) {
      fastify.log.error(err, 'Failed to create ElevenLabs agent');
      return sendServiceError(reply, err, 'Failed to create agent');
    }
  });

  fastify.post('/elevenlabs-agents/screening-pack', adminOnly, async (_request, reply) => {
    try {
      const created = await createScreeningAgentPack({ prisma: fastify.prisma });
      return successResponse(reply, {
        data: created,
        message: 'US, India, and Mexico screening agents are ready'
      }, 201);
    } catch (err) {
      fastify.log.error(err, 'Failed to create screening agent pack');
      return sendServiceError(reply, err, 'Failed to create screening agents');
    }
  });

  fastify.get('/elevenlabs-agents/:agentId', adminOnly, async (request, reply) => {
    try {
      const agent = await getAgent(request.params.agentId, {
        prisma: fastify.prisma,
        mappingId: request.query?.mappingId
      });
      return successResponse(reply, { data: agent, message: 'Agent retrieved' });
    } catch (err) {
      fastify.log.error(err, 'Failed to get ElevenLabs agent');
      return sendServiceError(reply, err, 'Failed to get agent');
    }
  });

  fastify.patch('/elevenlabs-agents/:agentId', adminOnly, async (request, reply) => {
    const { form, mappingId } = request.body || {};
    if (!form || typeof form !== 'object') {
      return badRequestError(reply, 'form is required');
    }
    try {
      const updated = await updateAgent(request.params.agentId, form, {
        mappingId,
        prisma: fastify.prisma
      });
      return successResponse(reply, { data: updated, message: 'Agent updated' });
    } catch (err) {
      fastify.log.error(err, 'Failed to update ElevenLabs agent');
      return sendServiceError(reply, err, 'Failed to update agent');
    }
  });
}
