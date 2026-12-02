/**
 * Consent Management Router
 * GDPR/CCPA compliance endpoints
 * 
 * Routes:
 * - GET /compliance/consent/:candidateId - Get all consent status
 * - POST /compliance/consent/grant - Grant consent
 * - POST /compliance/consent/revoke - Revoke consent
 * - POST /compliance/consent/export - Export personal data (portability)
 * - DELETE /compliance/consent/delete - Delete personal data (erasure)
 * - POST /compliance/consent/object - Record objection
 * - GET /compliance/consent/:candidateId/audit - Get audit log
 */

export default async function consentRoutes(fastify, options) {
  const { prisma } = fastify;

  /**
   * GET /compliance/consent/:candidateId
   * Get all consent status for a candidate
   */
  fastify.get('/consent/:candidateId', {
    schema: {
      params: {
        type: 'object',
        properties: {
          candidateId: { type: 'integer' }
        },
        required: ['candidateId']
      }
    }
  }, async (request, reply) => {
    try {
      const { candidateId } = request.params;
      
      const consentService = await import('../services/compliance/consentService.js');
      const status = await consentService.getConsentStatus(prisma, candidateId);
      
      return reply.send({
        success: true,
        data: status
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(400).send({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * POST /compliance/consent/grant
   * Grant consent for a specific purpose
   */
  fastify.post('/consent/grant', {
    schema: {
      body: {
        type: 'object',
        properties: {
          candidateId: { type: 'integer' },
          consentType: { type: 'string', enum: ['STORAGE', 'ANALYTICS', 'COMMUNICATION', 'AI_PROCESSING'] },
          legalBasis: { type: 'string', enum: ['consent', 'legitimate_interest', 'contract'] },
          purpose: { type: 'string' },
          retentionDays: { type: 'integer' },
          thirdPartyShare: { type: 'boolean' }
        },
        required: ['candidateId', 'consentType']
      }
    }
  }, async (request, reply) => {
    try {
      const { candidateId, consentType, legalBasis, purpose, retentionDays, thirdPartyShare } = request.body;
      
      // Get client IP and user agent
      const ipAddress = request.ip || request.headers['x-forwarded-for'];
      const userAgent = request.headers['user-agent'];
      
      const consentService = await import('../services/compliance/consentService.js');
      const result = await consentService.grantConsent(prisma, {
        candidateId,
        consentType,
        ipAddress,
        userAgent,
        legalBasis,
        purpose,
        retentionDays,
        thirdPartyShare
      });
      
      return reply.send({
        success: true,
        message: `Consent granted for ${consentType}`,
        data: result
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(400).send({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * POST /compliance/consent/revoke
   * Revoke consent for a specific purpose
   */
  fastify.post('/consent/revoke', {
    schema: {
      body: {
        type: 'object',
        properties: {
          candidateId: { type: 'integer' },
          consentType: { type: 'string', enum: ['STORAGE', 'ANALYTICS', 'COMMUNICATION', 'AI_PROCESSING'] },
          reason: { type: 'string' }
        },
        required: ['candidateId', 'consentType']
      }
    }
  }, async (request, reply) => {
    try {
      const { candidateId, consentType, reason } = request.body;
      
      const ipAddress = request.ip || request.headers['x-forwarded-for'];
      const userAgent = request.headers['user-agent'];
      
      const consentService = await import('../services/compliance/consentService.js');
      const result = await consentService.revokeConsent(prisma, {
        candidateId,
        consentType,
        ipAddress,
        userAgent,
        reason
      });
      
      return reply.send({
        success: true,
        message: `Consent revoked for ${consentType}`,
        data: result
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(400).send({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * POST /compliance/consent/export
   * Export candidate's personal data (Right to Portability - GDPR Article 20)
   */
  fastify.post('/consent/export', {
    schema: {
      body: {
        type: 'object',
        properties: {
          candidateId: { type: 'integer' }
        },
        required: ['candidateId']
      }
    }
  }, async (request, reply) => {
    try {
      const { candidateId } = request.body;
      
      const ipAddress = request.ip || request.headers['x-forwarded-for'];
      const userAgent = request.headers['user-agent'];
      
      const consentService = await import('../services/compliance/consentService.js');
      const exportBundle = await consentService.exportPersonalData(prisma, {
        candidateId,
        ipAddress,
        userAgent
      });
      
      return reply.send({
        success: true,
        data: exportBundle
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(400).send({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * DELETE /compliance/consent/delete
   * Delete candidate's personal data (Right to Erasure - GDPR Article 17)
   */
  fastify.delete('/consent/delete', {
    schema: {
      body: {
        type: 'object',
        properties: {
          candidateId: { type: 'integer' },
          reason: { type: 'string' }
        },
        required: ['candidateId']
      }
    }
  }, async (request, reply) => {
    try {
      const { candidateId, reason } = request.body;
      
      const ipAddress = request.ip || request.headers['x-forwarded-for'];
      const userAgent = request.headers['user-agent'];
      
      const consentService = await import('../services/compliance/consentService.js');
      const result = await consentService.deletePersonalData(prisma, {
        candidateId,
        ipAddress,
        userAgent,
        reason
      });
      
      return reply.send({
        success: true,
        message: result.message,
        data: result
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(400).send({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * POST /compliance/consent/object
   * Record objection to processing (Right to Object - GDPR Article 21)
   */
  fastify.post('/consent/object', {
    schema: {
      body: {
        type: 'object',
        properties: {
          candidateId: { type: 'integer' },
          consentType: { type: 'string', enum: ['STORAGE', 'ANALYTICS', 'COMMUNICATION', 'AI_PROCESSING'] },
          reason: { type: 'string' }
        },
        required: ['candidateId', 'consentType']
      }
    }
  }, async (request, reply) => {
    try {
      const { candidateId, consentType, reason } = request.body;
      
      const ipAddress = request.ip || request.headers['x-forwarded-for'];
      const userAgent = request.headers['user-agent'];
      
      const consentService = await import('../services/compliance/consentService.js');
      const result = await consentService.recordObjection(prisma, {
        candidateId,
        consentType,
        ipAddress,
        userAgent,
        reason
      });
      
      return reply.send({
        success: true,
        message: result.message,
        data: result
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(400).send({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /compliance/consent/:candidateId/audit
   * Get consent audit log for a candidate
   */
  fastify.get('/consent/:candidateId/audit', {
    schema: {
      params: {
        type: 'object',
        properties: {
          candidateId: { type: 'integer' }
        },
        required: ['candidateId']
      },
      querystring: {
        type: 'object',
        properties: {
          consentType: { type: 'string', enum: ['STORAGE', 'ANALYTICS', 'COMMUNICATION', 'AI_PROCESSING'] },
          limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 }
        }
      }
    }
  }, async (request, reply) => {
    try {
      const { candidateId } = request.params;
      const { consentType, limit } = request.query;
      
      const consentService = await import('../services/compliance/consentService.js');
      const auditLog = await consentService.getAuditLog(prisma, {
        candidateId,
        consentType,
        limit: limit || 50
      });
      
      return reply.send({
        success: true,
        data: auditLog
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(400).send({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /compliance/consent/types
   * Get available consent types
   */
  fastify.get('/consent/types', async (request, reply) => {
    return reply.send({
      success: true,
      data: {
        consentTypes: ['STORAGE', 'ANALYTICS', 'COMMUNICATION', 'AI_PROCESSING'],
        legalBases: ['consent', 'legitimate_interest', 'contract']
      }
    });
  });
}
