/**
 * Credit Alert Router
 * API endpoints for credit alert configuration, status, and management.
 *
 * Adapted for stable-production:
 *  - No RBAC (requirePermission) — uses legacy org membership checks only
 *  - Uses CreditAlertService and CreditHooks ported to stable-prod
 *  - Mounted under /api/billing (handled by server.js registration)
 */

import CreditAlertService from '../../services/billing/creditAlertService.js';
import CreditHooks from '../../services/billing/creditHooks.js';

async function creditAlertRoutes(fastify, options) {
  const creditAlertService = new CreditAlertService(fastify.prisma);
  const creditHooks = new CreditHooks(fastify.prisma);

  // ─── Helpers ─────────────────────────────────────────────────────────────

  /**
   * Verify the authenticated user is a member of the given organization.
   * Matches the legacy pattern used across stable-prod billing routes.
   */
  const verifyOrgAccess = async (request, organizationId) => {
    organizationId = parseInt(organizationId);
    if (isNaN(organizationId)) throw new Error('Invalid organization ID');

    const organization = await fastify.prisma.organizations.findFirst({
      where: {
        id: organizationId,
        OR: [
          { createdBy: request.user.id },
          { maintainerId: request.user.id },
          { members: { some: { userId: request.user.id } } },
        ],
      },
    });

    if (!organization) {
      throw new Error('Access denied. You are not a member of this organization.');
    }
    return true;
  };

  /**
   * Verify the authenticated user is an admin (creator or maintainer) of the org.
   */
  const verifyOrgAdmin = async (request, organizationId) => {
    organizationId = parseInt(organizationId);
    if (isNaN(organizationId)) throw new Error('Invalid organization ID');

    const organization = await fastify.prisma.organizations.findFirst({
      where: {
        id: organizationId,
        OR: [
          { createdBy: request.user.id },
          { maintainerId: request.user.id },
        ],
      },
    });

    if (!organization) {
      throw new Error('Access denied. Admin privileges required.');
    }
    return true;
  };

  // ─── Routes ──────────────────────────────────────────────────────────────

  /**
   * GET /billing/credits/:organizationId/alerts/status
   * Returns current credit usage percentage, thresholds, and last alerted level.
   */
  fastify.get(
    '/credits/:organizationId/alerts/status',
    {
      preHandler: [fastify.authenticate],
      schema: {
        params: {
          type: 'object',
          properties: { organizationId: { type: 'integer' } },
          required: ['organizationId'],
        },
      },
    },
    async (request, reply) => {
      try {
        const { organizationId } = request.params;
        await verifyOrgAccess(request, organizationId);

        const status = await creditAlertService.getAlertStatus(fastify.prisma, {
          organizationId,
          serviceType: null, // all services
        });

        return reply.send({ success: true, data: status });
      } catch (error) {
        request.log.error(error);
        return reply.status(error.message.startsWith('Access denied') ? 403 : 500).send({
          success: false,
          error: error.message,
        });
      }
    }
  );

  /**
   * POST /billing/credits/configure
   * Configure custom alert thresholds for an organization.
   * Body: { organizationId, customThresholds: { warning, critical, action } }
   */
  fastify.post(
    '/credits/configure',
    {
      preHandler: [fastify.authenticate],
      schema: {
        body: {
          type: 'object',
          properties: {
            organizationId: { type: 'integer' },
            customThresholds: {
              type: 'object',
              properties: {
                warning: { type: 'number', minimum: 0, maximum: 100 },
                critical: { type: 'number', minimum: 0, maximum: 100 },
                action: { type: 'number', minimum: 0, maximum: 100 },
              },
            },
          },
          required: ['organizationId', 'customThresholds'],
        },
      },
    },
    async (request, reply) => {
      try {
        const { organizationId, customThresholds } = request.body;
        await verifyOrgAdmin(request, organizationId);

        const result = await creditAlertService.configureThresholds(fastify.prisma, {
          organizationId,
          customThresholds,
        });

        return reply.send({ success: true, data: result });
      } catch (error) {
        request.log.error(error);
        const status = error.message.startsWith('Access denied') ? 403 : 400;
        return reply.status(status).send({ success: false, error: error.message });
      }
    }
  );

  /**
   * POST /billing/credits/:organizationId/alerts/test
   * Trigger a test alert for verification purposes (simulates 50% warning).
   */
  fastify.post(
    '/credits/:organizationId/alerts/test',
    {
      preHandler: [fastify.authenticate],
      schema: {
        params: {
          type: 'object',
          properties: { organizationId: { type: 'integer' } },
          required: ['organizationId'],
        },
        body: {
          type: 'object',
          properties: {
            serviceType: { type: 'string' },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { organizationId } = request.params;
        const { serviceType = 'ASSESSMENT' } = request.body || {};

        await verifyOrgAdmin(request, organizationId);

        const result = await creditAlertService.sendAlert(fastify.prisma, {
          organizationId,
          threshold: 'warning',
          percentage: 50,
          serviceType,
        });

        return reply.send({
          success: true,
          message: 'Test alert sent successfully',
          data: result,
        });
      } catch (error) {
        request.log.error(error);
        const status = error.message.startsWith('Access denied') ? 403 : 500;
        return reply.status(status).send({ success: false, error: error.message });
      }
    }
  );

  /**
   * GET /billing/credits/:organizationId/alerts/history
   * Returns alert history from AuditLog (stable-prod; replaces NotificationLog).
   */
  fastify.get(
    '/credits/:organizationId/alerts/history',
    {
      preHandler: [fastify.authenticate],
      schema: {
        params: {
          type: 'object',
          properties: { organizationId: { type: 'integer' } },
          required: ['organizationId'],
        },
        querystring: {
          type: 'object',
          properties: {
            limit: { type: 'integer', default: 50 },
            offset: { type: 'integer', default: 0 },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { organizationId } = request.params;
        const { limit = 50, offset = 0 } = request.query;

        await verifyOrgAccess(request, organizationId);

        const history = await creditAlertService.getAlertHistory(fastify.prisma, {
          organizationId,
          limit: parseInt(limit),
          offset: parseInt(offset),
        });

        return reply.send({ success: true, data: history });
      } catch (error) {
        request.log.error(error);
        const status = error.message.startsWith('Access denied') ? 403 : 500;
        return reply.status(status).send({ success: false, error: error.message });
      }
    }
  );

  /**
   * GET /billing/credits/:organizationId/alerts/paused-status
   * Check whether non-critical AI features are currently paused.
   */
  fastify.get(
    '/credits/:organizationId/alerts/paused-status',
    {
      preHandler: [fastify.authenticate],
      schema: {
        params: {
          type: 'object',
          properties: { organizationId: { type: 'integer' } },
          required: ['organizationId'],
        },
      },
    },
    async (request, reply) => {
      try {
        const { organizationId } = request.params;
        await verifyOrgAccess(request, organizationId);

        const isPaused = await creditHooks.areFeaturesPaused(fastify.prisma, organizationId);

        const latestAction = await fastify.prisma.auditLog.findFirst({
          where: {
            organizationId: parseInt(organizationId),
            action: { in: ['AUTO_PAUSE_NON_CRITICAL_FEATURES', 'AUTO_RESUME_CREDITS'] }
          },
          orderBy: { createdAt: 'desc' }
        });

        const details = latestAction?.details || {};

        return reply.send({
          success: true,
          data: {
            isPaused,
            pausedAt: isPaused ? details.pausedAt : null,
            pauseReason: isPaused ? details.pauseReason : null,
            pausedServiceType: isPaused ? details.serviceType : null,
          },
        });
      } catch (error) {
        request.log.error(error);
        const status = error.message.startsWith('Access denied') ? 403 : 500;
        return reply.status(status).send({ success: false, error: error.message });
      }
    }
  );

  /**
   * POST /billing/credits/:organizationId/alerts/resume
   * Resume non-critical features (admin action after credit replenishment).
   */
  fastify.post(
    '/credits/:organizationId/alerts/resume',
    {
      preHandler: [fastify.authenticate],
      schema: {
        params: {
          type: 'object',
          properties: { organizationId: { type: 'integer' } },
          required: ['organizationId'],
        },
      },
    },
    async (request, reply) => {
      try {
        const { organizationId } = request.params;
        await verifyOrgAdmin(request, organizationId);

        const result = await creditHooks.resumeNonCriticalFeatures(fastify.prisma, {
          organizationId,
        });

        return reply.send({ success: true, data: result });
      } catch (error) {
        request.log.error(error);
        const status = error.message.startsWith('Access denied') ? 403 : 500;
        return reply.status(status).send({ success: false, error: error.message });
      }
    }
  );
}

export default creditAlertRoutes;
