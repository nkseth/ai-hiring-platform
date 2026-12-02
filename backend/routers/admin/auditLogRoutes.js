/**
 * Audit Log Admin Routes
 * Provides endpoints for querying audit logs from the admin dashboard.
 */

import {
  successWithData,
  paginatedResponse,
  badRequestError,
  internalServerError
} from '../../services/utils/responseHandler.js';

const VALID_ACTIONS = [
  'LOGIN',
  'LOGOUT',
  'CREATE_JOB',
  'UPDATE_JOB',
  'DELETE_JOB',
  'CREATE_CANDIDATE',
  'UPDATE_CANDIDATE',
  'DELETE_CANDIDATE',
  'SCREENING_CALL',
  'ASSESSMENT_ATTEMPT',
  'INTERVIEW_SCHEDULED',
  'CREDIT_DEDUCTION',
  'CREDIT_ALLOCATION',
  'BULK_ACTION',
  'IMPERSONATE',
  'ORGANIZATION_CREATE',
  'ORGANIZATION_UPDATE',
  'USER_CREATE',
  'USER_UPDATE',
  'ROLE_ASSIGN'
];

const VALID_STATUSES = ['SUCCESS', 'FAILURE', 'WARNING'];
const VALID_ENTITY_TYPES = [
  'USER',
  'JOB',
  'CANDIDATE',
  'ORGANIZATION',
  'CREDIT',
  'BULK_ACTION',
  'SCREENING',
  'ASSESSMENT',
  'INTERVIEW',
  'ROLE'
];

async function auditLogRoutes(fastify, options) {
  /**
   * GET /api/admin/audit-logs
   * Query audit logs with filters and pagination.
   */
  fastify.get(
    '/',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'audit-logs'],
        summary: 'Query audit logs',
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', minimum: 1, default: 1 },
            pageSize: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            organizationId: { type: 'integer' },
            userId: { type: 'integer' },
            action: { type: 'string' },
            entityType: { type: 'string' },
            entityId: { type: 'string' },
            status: { type: 'string' },
            dateFrom: { type: 'string' },
            dateTo: { type: 'string' },
            search: { type: 'string' }
          }
        }
      }
    },
    async (request, reply) => {
      try {
        const {
          page = 1,
          pageSize = 20,
          organizationId,
          userId,
          action,
          entityType,
          entityId,
          status,
          dateFrom,
          dateTo,
          search
        } = request.query;

        if (status && !VALID_STATUSES.includes(status)) {
          return badRequestError(reply, `Invalid status. Allowed: ${VALID_STATUSES.join(', ')}`);
        }

        const where = {};

        if (organizationId) {
          where.organizationId = Number(organizationId);
        }
        if (userId) {
          where.userId = Number(userId);
        }
        if (action) {
          where.action = action;
        }
        if (entityType) {
          where.entityType = entityType;
        }
        if (entityId) {
          where.entityId = String(entityId);
        }
        if (status) {
          where.status = status;
        }
        if (dateFrom || dateTo) {
          where.createdAt = {};
          if (dateFrom) {
            const from = new Date(dateFrom);
            if (!Number.isNaN(from.getTime())) where.createdAt.gte = from;
          }
          if (dateTo) {
            const to = new Date(dateTo);
            if (!Number.isNaN(to.getTime())) {
              // Include the full end day when only a date is provided
              if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateTo))) {
                to.setHours(23, 59, 59, 999);
              }
              where.createdAt.lte = to;
            }
          }
        }
        if (search && String(search).trim()) {
          const term = String(search).trim();
          where.OR = [
            { action: { contains: term, mode: 'insensitive' } },
            { entityType: { contains: term, mode: 'insensitive' } },
            { entityId: { contains: term, mode: 'insensitive' } },
            { errorMessage: { contains: term, mode: 'insensitive' } },
            { ipAddress: { contains: term, mode: 'insensitive' } },
            {
              user: {
                OR: [
                  { email: { contains: term, mode: 'insensitive' } },
                  { firstName: { contains: term, mode: 'insensitive' } },
                  { lastName: { contains: term, mode: 'insensitive' } }
                ]
              }
            },
            {
              organization: {
                name: { contains: term, mode: 'insensitive' }
              }
            }
          ];
        }

        const skip = (parseInt(page, 10) - 1) * parseInt(pageSize, 10);
        const take = parseInt(pageSize, 10);

        const [auditLogs, total] = await Promise.all([
          fastify.prisma.auditLog.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take,
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true
                }
              },
              organization: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          }),
          fastify.prisma.auditLog.count({ where })
        ]);

        return paginatedResponse(reply, {
          data: auditLogs,
          total,
          page: parseInt(page, 10),
          pageSize: parseInt(pageSize, 10),
          message: 'Audit logs retrieved successfully'
        });
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch audit logs');
        return internalServerError(reply, 'Failed to fetch audit logs');
      }
    }
  );

  /**
   * GET /api/admin/audit-logs/filters
   * Get distinct values for audit log filters.
   */
  fastify.get(
    '/filters',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'audit-logs'],
        summary: 'Get audit log filter options'
      }
    },
    async (request, reply) => {
      try {
        const [actions, entityTypes, statuses] = await Promise.all([
          fastify.prisma.auditLog.groupBy({ by: ['action'], _count: { action: true } }),
          fastify.prisma.auditLog.groupBy({ by: ['entityType'], _count: { entityType: true } }),
          fastify.prisma.auditLog.groupBy({ by: ['status'], _count: { status: true } })
        ]);

        const dbActions = actions.map((a) => a.action).filter(Boolean);
        const dbEntityTypes = entityTypes.map((e) => e.entityType).filter(Boolean);
        const dbStatuses = statuses.map((s) => s.status).filter(Boolean);

        return successWithData(reply, {
          actions: Array.from(new Set([...VALID_ACTIONS, ...dbActions])).sort(),
          entityTypes: Array.from(new Set([...VALID_ENTITY_TYPES, ...dbEntityTypes])).sort(),
          statuses: Array.from(new Set([...VALID_STATUSES, ...dbStatuses])).sort()
        });
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch audit log filters');
        // Fall back to static options so the UI still works
        return successWithData(reply, {
          actions: [...VALID_ACTIONS],
          entityTypes: [...VALID_ENTITY_TYPES],
          statuses: [...VALID_STATUSES]
        });
      }
    }
  );

  /**
   * GET /api/admin/audit-logs/stats
   * Get high-level audit log statistics.
   */
  fastify.get(
    '/stats',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'audit-logs'],
        summary: 'Get audit log statistics',
        querystring: {
          type: 'object',
          properties: {
            hours: { type: 'integer', minimum: 1, maximum: 720, default: 24 }
          }
        }
      }
    },
    async (request, reply) => {
      try {
        const hours = parseInt(request.query.hours || 24);
        const since = new Date(Date.now() - hours * 60 * 60 * 1000);

        const [total, failures, byAction, byOrganization] = await Promise.all([
          fastify.prisma.auditLog.count({ where: { createdAt: { gte: since } } }),
          fastify.prisma.auditLog.count({ where: { createdAt: { gte: since }, status: 'FAILURE' } }),
          fastify.prisma.auditLog.groupBy({
            by: ['action'],
            where: { createdAt: { gte: since } },
            _count: { action: true }
          }),
          fastify.prisma.auditLog.groupBy({
            by: ['organizationId'],
            where: { createdAt: { gte: since } },
            _count: { organizationId: true },
            orderBy: { _count: { organizationId: 'desc' } },
            take: 10
          })
        ]);

        const orgIds = byOrganization
          .map(o => o.organizationId)
          .filter(Boolean);
        const orgs = orgIds.length
          ? await fastify.prisma.organizations.findMany({
              where: { id: { in: orgIds } },
              select: { id: true, name: true }
            })
          : [];
        const orgMap = new Map(orgs.map(o => [o.id, o.name]));

        return successWithData(reply, {
          total,
          failures,
          failureRate: total > 0 ? ((failures / total) * 100).toFixed(2) : 0,
          byAction: byAction.map(a => ({
            action: a.action,
            count: a._count.action
          })),
          byOrganization: byOrganization.map(o => ({
            organizationId: o.organizationId,
            organizationName: orgMap.get(o.organizationId) || 'Unknown',
            count: o._count.organizationId
          }))
        });
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch audit log stats');
        return internalServerError(reply, 'Failed to fetch audit log stats');
      }
    }
  );
}

export default auditLogRoutes;
