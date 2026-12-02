/**
 * Organization Health Admin Routes
 * Provides a per-organization operational health snapshot for support staff.
 */

import {
  successWithData,
  paginatedResponse,
  notFoundError,
  internalServerError
} from '../../services/utils/responseHandler.js';

async function organizationHealthRoutes(fastify, options) {
  /**
   * GET /api/admin/organizations/:id/health
   * Get a comprehensive health snapshot for a single organization.
   */
  fastify.get(
    '/:id/health',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'organizations', 'health'],
        summary: 'Get organization health snapshot',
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
        const orgId = Number(request.params.id);

        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: orgId },
          include: {
            creator: { select: { id: true, firstName: true, lastName: true, email: true } },
            maintainer: { select: { id: true, firstName: true, lastName: true, email: true } }
          }
        });

        if (!organization) {
          return notFoundError(reply, 'Organization not found');
        }

        const [
          memberCount,
          creditSummary,
          recentTransactions,
          jobStats,
          candidateStats,
          recentFailures,
          lastActivity,
          verificationStatus
        ] = await Promise.all([
          fastify.prisma.organizationMember.count({ where: { orgId: orgId } }),

          fastify.prisma.organizationCredit.groupBy({
            by: ['serviceType'],
            where: { organizationId: orgId },
            _sum: {
              subscriptionCredits: true,
              boosterCredits: true,
              consumedCredits: true
            }
          }),

          fastify.prisma.creditTransaction.findMany({
            where: { organizationId: orgId },
            orderBy: { createdAt: 'desc' },
            take: 10,
            select: {
              id: true,
              serviceType: true,
              creditType: true,
              amount: true,
              transactionType: true,
              description: true,
              createdAt: true
            }
          }),

          fastify.prisma.jobs.aggregate({
            where: { organizationId: orgId },
            _count: { id: true },
            _max: { createdAt: true }
          }),

          fastify.prisma.jobUser.aggregate({
            where: { organizationId: orgId },
            _count: { id: true },
            _max: { createdAt: true }
          }),

          fastify.prisma.auditLog.findMany({
            where: {
              organizationId: orgId,
              status: 'FAILURE',
              createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
            },
            orderBy: { createdAt: 'desc' },
            take: 10,
            select: {
              id: true,
              action: true,
              entityType: true,
              entityId: true,
              errorMessage: true,
              createdAt: true
            }
          }),

          fastify.prisma.$queryRaw`
            SELECT
              MAX("created_at") as last_activity
            FROM (
              SELECT "created_at" FROM "jobs" WHERE "organization" = ${orgId}
              UNION ALL
              SELECT "created_at" FROM "job_users" WHERE "organization_id" = ${orgId}
              UNION ALL
              SELECT "created_at" FROM "credit_transactions" WHERE "organization_id" = ${orgId}
              UNION ALL
              SELECT "created_at" FROM "audit_logs" WHERE "organization_id" = ${orgId}
            ) recent
          `,

          fastify.prisma.organizationVerificationRequest.findFirst({
            where: { organizationId: orgId },
            orderBy: { createdAt: 'desc' },
            select: { status: true, createdAt: true, reviewedAt: true }
          })
        ]);

        const creditsByService = creditSummary.map(c => ({
          serviceType: c.serviceType,
          subscriptionCredits: Number(c._sum.subscriptionCredits || 0),
          boosterCredits: Number(c._sum.boosterCredits || 0),
          consumedCredits: Number(c._sum.consumedCredits || 0),
          remaining: Number(c._sum.subscriptionCredits || 0) + Number(c._sum.boosterCredits || 0) - Number(c._sum.consumedCredits || 0)
        }));

        const totalRemaining = creditsByService.reduce((sum, c) => sum + c.remaining, 0);
        const totalConsumed = creditsByService.reduce((sum, c) => sum + c.consumedCredits, 0);

        return successWithData(reply, {
          organization: {
            id: organization.id,
            name: organization.name,
            email: organization.email,
            domain: organization.domain,
            isActive: !organization.deletedAt,
            isVerified: organization.verified,
            createdAt: organization.createdAt,
            creator: organization.creator,
            maintainer: organization.maintainer
          },
          summary: {
            memberCount,
            jobCount: jobStats._count.id,
            candidateCount: candidateStats._count.id,
            totalRemainingCredits: totalRemaining,
            totalConsumedCredits: totalConsumed,
            recentFailureCount: recentFailures.length,
            lastActivity: lastActivity[0]?.last_activity || null,
            lastJobCreatedAt: jobStats._max.createdAt,
            lastCandidateCreatedAt: candidateStats._max.createdAt
          },
          credits: creditsByService,
          recentTransactions,
          recentFailures,
          verificationStatus
        });
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch organization health');
        return internalServerError(reply, 'Failed to fetch organization health');
      }
    }
  );

  /**
   * GET /api/admin/organizations/health-summary
   * Get a summary of all organizations for the health list view.
   */
  fastify.get(
    '/health-summary',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'organizations', 'health'],
        summary: 'Get organization health summary list',
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', minimum: 1, default: 1 },
            pageSize: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            search: { type: 'string' },
            sortBy: { type: 'string', enum: ['name', 'lastActivity', 'failureCount', 'remainingCredits'], default: 'lastActivity' },
            sortOrder: { type: 'string', enum: ['asc', 'desc'], default: 'desc' }
          }
        }
      }
    },
    async (request, reply) => {
      try {
        const {
          page = 1,
          pageSize = 20,
          search,
          sortBy = 'lastActivity',
          sortOrder = 'desc'
        } = request.query;

        const where = {};
        if (search) {
          where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { domain: { contains: search, mode: 'insensitive' } }
          ];
        }

        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        const [organizations, total] = await Promise.all([
          fastify.prisma.organizations.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take,
            select: {
              id: true,
              name: true,
              email: true,
              domain: true,
              verified: true,
              deletedAt: true,
              createdAt: true
            }
          }),
          fastify.prisma.organizations.count({ where })
        ]);

        const orgIds = organizations.map(o => o.id);

        const [memberCounts, creditTotals, failureCounts, lastJobDates, lastCandidateDates] = await Promise.all([
          fastify.prisma.organizationMember.groupBy({
            by: ['orgId'],
            where: { orgId: { in: orgIds } },
            _count: { orgId: true }
          }),
          fastify.prisma.organizationCredit.groupBy({
            by: ['organizationId'],
            where: { organizationId: { in: orgIds } },
            _sum: {
              subscriptionCredits: true,
              boosterCredits: true,
              consumedCredits: true
            }
          }),
          fastify.prisma.auditLog.groupBy({
            by: ['organizationId'],
            where: {
              organizationId: { in: orgIds },
              status: 'FAILURE',
              createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
            },
            _count: { organizationId: true }
          }),
          fastify.prisma.jobs.groupBy({
            by: ['organizationId'],
            where: { organizationId: { in: orgIds } },
            _max: { createdAt: true }
          }),
          fastify.prisma.jobUser.groupBy({
            by: ['organizationId'],
            where: { organizationId: { in: orgIds } },
            _max: { createdAt: true }
          })
        ]);

        const toMap = (arr, key) =>
          new Map(arr.map(item => [item[key], item]));

        const memberCountMap = toMap(memberCounts, 'orgId');
        const creditMap = toMap(creditTotals, 'organizationId');
        const failureMap = toMap(failureCounts, 'organizationId');
        const lastJobMap = toMap(lastJobDates, 'organizationId');
        const lastCandidateMap = toMap(lastCandidateDates, 'organizationId');

        const data = organizations.map(org => {
          const credit = creditMap.get(org.id)?._sum || {};
          const remaining =
            Number(credit.subscriptionCredits || 0) +
            Number(credit.boosterCredits || 0) -
            Number(credit.consumedCredits || 0);
          const lastJob = lastJobMap.get(org.id)?._max?.createdAt;
          const lastCandidate = lastCandidateMap.get(org.id)?._max?.createdAt;
          const lastActivity = [lastJob, lastCandidate, org.createdAt]
            .filter(Boolean)
            .sort((a, b) => new Date(b) - new Date(a))[0];

          return {
            ...org,
            isActive: !org.deletedAt,
            isVerified: org.verified,
            memberCount: memberCountMap.get(org.id)?._count?.orgId || 0,
            remainingCredits: remaining,
            consumedCredits: Number(credit.consumedCredits || 0),
            recentFailureCount: failureMap.get(org.id)?._count?.organizationId || 0,
            lastActivity
          };
        });

        const sortFieldMap = {
          name: 'name',
          lastActivity: 'lastActivity',
          failureCount: 'recentFailureCount',
          remainingCredits: 'remainingCredits'
        };

        const field = sortFieldMap[sortBy] || 'lastActivity';
        data.sort((a, b) => {
          let aVal = a[field];
          let bVal = b[field];
          if (aVal === null) aVal = sortOrder === 'asc' ? Infinity : -Infinity;
          if (bVal === null) bVal = sortOrder === 'asc' ? Infinity : -Infinity;

          if (typeof aVal === 'string') {
            return sortOrder === 'asc'
              ? aVal.localeCompare(bVal)
              : bVal.localeCompare(aVal);
          }

          return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        });

        return paginatedResponse(reply, {
          data,
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          message: 'Organization health summary retrieved successfully'
        });
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch organization health summary');
        return internalServerError(reply, 'Failed to fetch organization health summary');
      }
    }
  );
}

export default organizationHealthRoutes;
