/**
 * Bulk Operations Admin Routes
 * Provides visibility and control over bulk action jobs from the admin dashboard.
 */

import {
  successWithData,
  paginatedResponse,
  notFoundError,
  internalServerError
} from '../../services/utils/responseHandler.js';

async function bulkOperationsRoutes(fastify, options) {
  /**
   * GET /api/admin/bulk-operations
   * List bulk operations with filters and pagination.
   */
  fastify.get(
    '/',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'bulk-operations'],
        summary: 'List bulk operations',
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', minimum: 1, default: 1 },
            pageSize: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            organizationId: { type: 'integer' },
            status: { type: 'string' },
            actionType: { type: 'string' },
            dateFrom: { type: 'string', format: 'date-time' },
            dateTo: { type: 'string', format: 'date-time' }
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
          status,
          actionType,
          dateFrom,
          dateTo
        } = request.query;

        const where = {};
        if (organizationId) where.organizationId = Number(organizationId);
        if (status) where.status = status;
        if (actionType) where.actionType = actionType;
        if (dateFrom || dateTo) {
          where.createdAt = {};
          if (dateFrom) where.createdAt.gte = new Date(dateFrom);
          if (dateTo) where.createdAt.lte = new Date(dateTo);
        }

        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        const [bulkActions, total] = await Promise.all([
          fastify.prisma.bulkAction.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take,
            include: {
              organization: {
                select: { id: true, name: true, email: true }
              },
              creator: {
                select: { id: true, firstName: true, lastName: true, email: true }
              },
              job: {
                select: { id: true, title: true }
              }
            }
          }),
          fastify.prisma.bulkAction.count({ where })
        ]);

        return paginatedResponse(reply, {
          data: bulkActions,
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          message: 'Bulk operations retrieved successfully'
        });
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch bulk operations');
        return internalServerError(reply, 'Failed to fetch bulk operations');
      }
    }
  );

  /**
   * GET /api/admin/bulk-operations/:id
   * Get detailed information about a single bulk operation.
   */
  fastify.get(
    '/:id',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'bulk-operations'],
        summary: 'Get bulk operation details',
        params: {
          type: 'object',
          properties: {
            id: { type: 'integer' }
          },
          required: ['id']
        }
      }
    },
    async (request, reply) => {
      try {
        const id = Number(request.params.id);
        const bulkAction = await fastify.prisma.bulkAction.findUnique({
          where: { id },
          include: {
            organization: {
              select: { id: true, name: true, email: true }
            },
            creator: {
              select: { id: true, firstName: true, lastName: true, email: true }
            },
            job: {
              select: { id: true, title: true }
            }
          }
        });

        if (!bulkAction) {
          return notFoundError(reply, 'Bulk operation not found');
        }

        return successWithData(reply, bulkAction);
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch bulk operation');
        return internalServerError(reply, 'Failed to fetch bulk operation');
      }
    }
  );

  /**
   * GET /api/admin/bulk-operations/filters
   * Get distinct filter values for bulk operations.
   */
  fastify.get(
    '/filters',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'bulk-operations'],
        summary: 'Get bulk operation filter options'
      }
    },
    async (request, reply) => {
      try {
        const [statuses, actionTypes] = await Promise.all([
          fastify.prisma.bulkAction.groupBy({ by: ['status'], _count: { status: true } }),
          fastify.prisma.bulkAction.groupBy({ by: ['actionType'], _count: { actionType: true } })
        ]);

        return successWithData(reply, {
          statuses: statuses.map(s => s.status).sort(),
          actionTypes: actionTypes.map(a => a.actionType).sort()
        });
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch bulk operation filters');
        return internalServerError(reply, 'Failed to fetch bulk operation filters');
      }
    }
  );
}

export default bulkOperationsRoutes;
