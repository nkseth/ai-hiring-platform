/**
 * Bulk Actions Router
 * API endpoints for creating, listing, previewing, and managing bulk actions.
 * Follows existing Fastify plugin pattern.
 */

import {
  createBulkActionSchema,
  getBulkActionSchema,
  listBulkActionsSchema,
  cancelBulkActionSchema,
  previewBulkActionSchema,
} from './schema.js';

import { BulkActionService } from '../../services/bulkActions/bulkActionService.js';
import { EligibilityChecker } from '../../services/bulkActions/eligibilityChecker.js';
import { generateCsv, ALLOWED_EXPORT_FIELDS, DEFAULT_FIELDS } from '../../services/bulkActions/handlers/exportData.js';

async function bulkActionRoutes(fastify, _options) {

  // ── GET /api/bulk-actions/export ── Download CSV export of filtered candidates ──
  fastify.get(
    '/export',
    {
      schema: {
        querystring: {
          type: 'object',
          required: ['jobId'],
          properties: {
            jobId: { type: 'integer' },
            fields: { type: 'string' }, // Comma-separated field names
            currentStage: { type: 'string' },
            stageStatus: { type: 'string' },
            stageScoreMin: { type: 'number' },
            stageScoreMax: { type: 'number' },
            hasPhone: { type: 'boolean' },
            hasEmail: { type: 'boolean' },
            hasAssessment: { type: 'boolean' },
            appliedAfter: { type: 'string', format: 'date-time' },
            appliedBefore: { type: 'string', format: 'date-time' },
            candidateIds: { type: 'string' }, // Comma-separated IDs
          },
        },
      },
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('bulk-actions', 'read')],
    },
    async (request, reply) => {
      const {
        jobId,
        fields: fieldsParam,
        currentStage,
        stageStatus,
        stageScoreMin,
        stageScoreMax,
        hasPhone,
        hasEmail,
        hasAssessment,
        appliedAfter,
        appliedBefore,
        candidateIds: candidateIdsParam,
      } = request.query;
      const organizationId = request.user.organizationId;

      try {
        // Verify job ownership
        const job = await fastify.prisma.jobs.findFirst({
          where: { id: jobId, organizationId, deletedAt: null },
          select: { id: true, title: true },
        });

        if (!job) {
          return reply.status(404).send({ error: 'Job not found or does not belong to your organization' });
        }

        // Parse and validate fields
        let fields = DEFAULT_FIELDS;
        if (fieldsParam) {
          const requested = fieldsParam.split(',').map((f) => f.trim()).filter(Boolean);
          fields = requested.filter((f) => ALLOWED_EXPORT_FIELDS.includes(f));
          if (fields.length === 0) fields = DEFAULT_FIELDS;
        }

        // Build candidate query
        const where = { jobId, organizationId, deletedAt: null };

        if (candidateIdsParam) {
          const ids = candidateIdsParam.split(',').map((id) => parseInt(id.trim(), 10)).filter((id) => !isNaN(id));
          if (ids.length > 0) where.id = { in: ids };
        }

        if (currentStage || stageStatus) {
          const stageFilter = {};
          if (currentStage) {
            // Filter by current stage in candidateProgress
            if (!where.AND) where.AND = [];
            where.AND.push({
              candidateProgress: {
                currentStage: {
                  stageType: currentStage,
                },
              },
            });
          }
          if (stageStatus) {
            // Filter for the current stage's status in stageProgressItems
            if (!where.AND) where.AND = [];
            where.AND.push({
              candidateProgress: {
                stageProgressItems: {
                  some: {
                    status: stageStatus,
                  },
                },
              },
            });
          }
        }

        // Score filtering - filter by stage's score in stageProgressItems
        if (stageScoreMin !== undefined || stageScoreMax !== undefined) {
          if (!where.AND) where.AND = [];
          where.AND.push({
            candidateProgress: {
              stageProgressItems: {
                some: {
                  stage: {
                    stageType: currentStage || undefined,
                  },
                  stageScore: {
                    ...(stageScoreMin !== undefined ? { gte: stageScoreMin } : {}),
                    ...(stageScoreMax !== undefined ? { lte: stageScoreMax } : {}),
                  },
                },
              },
            },
          });
        }
        if (hasPhone === true) where.phone = { not: null };
        if (hasPhone === false) where.phone = null;
        if (hasEmail === true) where.email = { not: null };
        if (hasEmail === false) where.email = null;
        if (hasAssessment === true) where.assessmentCandidateId = { not: null };
        if (hasAssessment === false) where.assessmentCandidateId = null;
        if (appliedAfter || appliedBefore) {
          where.createdAt = {};
          if (appliedAfter) where.createdAt.gte = new Date(appliedAfter);
          if (appliedBefore) where.createdAt.lte = new Date(appliedBefore);
        }

        // Fetch candidates
        const candidates = await fastify.prisma.jobUser.findMany({
          where,
          orderBy: { createdAt: 'desc' },
        });

        // Generate CSV
        const csv = generateCsv(candidates, fields);
        const jobTitle = (job.title || 'candidates').replace(/[^a-zA-Z0-9]/g, '_');
        const filename = `${jobTitle}_export_${new Date().toISOString().split('T')[0]}.csv`;

        return reply
          .header('Content-Type', 'text/csv; charset=utf-8')
          .header('Content-Disposition', `attachment; filename="${filename}"`)
          .send(csv);
      } catch (error) {
        request.log.error(error, 'Export failed');
        return reply.status(error.statusCode || 500).send({ error: error.message });
      }
    }
  );


  // ── POST /api/bulk-actions ── Create bulk action ──
  fastify.post(
    '/',
    {
      schema: createBulkActionSchema,
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('bulk-actions', 'write')],
    },
    async (request, reply) => {
      const { name, jobId, actionType, candidateIds, filterCriteria, actionConfig } = request.body;
      const organizationId = request.user.organizationId;
      const userId = request.user.id;

      try {
        const service = new BulkActionService(fastify.prisma);
        const result = await service.create({
          name,
          jobId,
          actionType,
          candidateIds,
          filterCriteria,
          actionConfig,
          organizationId,
          userId,
        });

        return reply.status(200).send(result);
      } catch (error) {
        return reply.status(error.statusCode || 500).send({ error: error.message });
      }
    }
  );

  // ── GET /api/bulk-actions/:id ── Get single bulk action ──
  fastify.get(
    '/:id',
    {
      schema: getBulkActionSchema,
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('bulk-actions', 'read')],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      try {
        const service = new BulkActionService(fastify.prisma);
        const result = await service.getById(Number(id), organizationId);
        return reply.status(200).send(result);
      } catch (error) {
        return reply.status(error.statusCode || 500).send({ error: error.message });
      }
    }
  );

  // ── GET /api/bulk-actions ── List bulk actions ──
  fastify.get(
    '/',
    {
      schema: listBulkActionsSchema,
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('bulk-actions', 'read')],
    },
    async (request, reply) => {
      const { jobId, status, actionType, search, page, limit } = request.query;
      const organizationId = request.user.organizationId;

      try {
        const service = new BulkActionService(fastify.prisma);
        const result = await service.list({
          organizationId,
          jobId: jobId ? Number(jobId) : undefined,
          status,
          actionType,
          search,
          page: page ? Number(page) : 1,
          limit: limit ? Number(limit) : 10,
        });
        return reply.status(200).send(result);
      } catch (error) {
        return reply.status(error.statusCode || 500).send({ error: error.message });
      }
    }
  );

  // ── POST /api/bulk-actions/:id/cancel ── Cancel bulk action ──
  fastify.post(
    '/:id/cancel',
    {
      schema: cancelBulkActionSchema,
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('bulk-actions', 'write')],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      try {
        const service = new BulkActionService(fastify.prisma);
        const result = await service.cancel(Number(id), organizationId);
        return reply.status(200).send(result);
      } catch (error) {
        return reply.status(error.statusCode || 500).send({ error: error.message });
      }
    }
  );

  // ── POST /api/bulk-actions/preview ── Preview eligible candidates ──
  fastify.post(
    '/preview',
    {
      schema: previewBulkActionSchema,
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('bulk-actions', 'write')],
    },
    async (request, reply) => {
      const { jobId, actionType, candidateIds = [], filterCriteria, actionConfig } = request.body;
      const organizationId = request.user.organizationId;

      try {
        // Verify job ownership
        const job = await fastify.prisma.jobs.findFirst({
          where: { id: jobId, organizationId, deletedAt: null },
        });

        if (!job) {
          return reply.status(404).send({ error: 'Job not found or does not belong to your organization' });
        }

        // Build query for candidates
        const where = {
          jobId,
          organizationId,
          deletedAt: null,
        };

        // Auto-filter based on action type
        if (actionType === 'SCHEDULE_SCREENING_CALL') {
          // Schedule screening: candidates must be in SCREENING stage
          where.currentStage = 'SCREENING';
        } else if (['CANCEL_SCREENING_CALL', 'RESCHEDULE_SCREENING_CALL'].includes(actionType)) {
          // Cancel/Reschedule: only candidates with scheduled screening in SCREENING stage
          where.currentStage = 'SCREENING';
          // Add filter to only include candidates with scheduled screening attempts
          where.candidateProgress = {
            some: {
              stageProgressItems: {
                some: {
                  attempts: {
                    some: {
                      attempts: {
                        some: {
                          status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
                        },
                      },
                    },
                  },
                },
              },
            },
          };
        } else if (actionType === 'ADD_TO_ASSESSMENT') {
          // Add to Assessment: candidates must be in ASSESSMENT stage
          where.currentStage = 'ASSESSMENT';
        } else if (actionType === 'SCHEDULE_INTERVIEW') {
          // Schedule Interview: candidates must be in INTERVIEW stage
          where.currentStage = 'INTERVIEW';
        }

        // If candidate IDs provided, use those; otherwise use filter or all job candidates
        if (candidateIds.length > 0) {
          where.id = { in: candidateIds };
        }

        // Apply filter criteria to narrow candidates
        if (filterCriteria) {
          // Stage and status filters — filter through candidateProgress.stageProgressItems
          // This matches how jobCandidatesFilterRoute filters candidates.
          // filters.currentStage maps to stageProgressItems.stage.stageType (HiringStageType enum)
          // filters.stageStatus maps to stageProgressItems.status (ProgressStatus enum: IN_PROGRESS, COMPLETED, etc.)
          // NOT to JobUser.stageStatus which is a different enum (JobUserStageStatus: PROCESSING, APPLIED, etc.)
          if (filterCriteria.currentStage || filterCriteria.stageStatus) {
            if (!where.AND) {
              where.AND = [];
            }

            // Build stage filter for stageProgressItems
            const stageFilter = {
              stage: {
                stageType: filterCriteria.currentStage,
              },
            };

            // If stageStatus is specified, add it to the filter
            if (filterCriteria.stageStatus) {
              stageFilter.status = filterCriteria.stageStatus;
            }

            // Add score filter if provided (only when status is COMPLETED)
            if (filterCriteria.stageScoreMin !== undefined && filterCriteria.stageStatus === 'COMPLETED') {
              stageFilter.stageScore = {
                gte: filterCriteria.stageScoreMin,
              };
            }
            if (filterCriteria.stageScoreMax !== undefined && filterCriteria.stageStatus === 'COMPLETED') {
              stageFilter.stageScore = {
                ...(stageFilter.stageScore || {}),
                lte: filterCriteria.stageScoreMax,
              };
            }

            // Filter by stage and status in stageProgressItems
            where.AND.push({
              candidateProgress: {
                stageProgressItems: {
                  some: stageFilter,
                },
              },
            });
          } else if (filterCriteria.stageScoreMin !== undefined || filterCriteria.stageScoreMax !== undefined) {
            // If no stage filter but score filter is provided, filter by current stage's score
            if (!where.AND) {
              where.AND = [];
            }
            where.AND.push({
              candidateProgress: {
                stageProgressItems: {
                  some: {
                    stage: {
                      stageType: filterCriteria.currentStage || undefined,
                    },
                    stageScore: {
                      ...(filterCriteria.stageScoreMin !== undefined ? { gte: filterCriteria.stageScoreMin } : {}),
                      ...(filterCriteria.stageScoreMax !== undefined ? { lte: filterCriteria.stageScoreMax } : {}),
                    },
                  },
                },
              },
            });
          }

          if (filterCriteria.hasPhone === true) where.phone = { not: null };
          if (filterCriteria.hasPhone === false) where.phone = null;
          if (filterCriteria.hasEmail === true) where.email = { not: null };
          if (filterCriteria.hasEmail === false) where.email = null;
          if (filterCriteria.hasAssessment === true) where.assessmentCandidateId = { not: null };
          if (filterCriteria.hasAssessment === false) where.assessmentCandidateId = null;
          if (filterCriteria.appliedAfter || filterCriteria.appliedBefore) {
            where.createdAt = {};
            if (filterCriteria.appliedAfter) where.createdAt.gte = new Date(filterCriteria.appliedAfter);
            if (filterCriteria.appliedBefore) where.createdAt.lte = new Date(filterCriteria.appliedBefore);
          }
        }

        const candidates = await fastify.prisma.jobUser.findMany({
          where,
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            currentStage: true,
            stageStatus: true,
            createdAt: true,
            deletedAt: true,
            assessmentCandidateId: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 500, // Cap preview to 500 candidates
        });

        // EXPORT_DATA doesn't need eligibility checking — all candidates are exportable
        if (actionType === 'EXPORT_DATA') {
          const exportCandidates = candidates.map((c) => ({
            id: c.id,
            name: c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim(),
            email: c.email,
            phone: c.phone,
            currentStage: c.currentStage,
            stageStatus: c.stageStatus,
            appliedAt: c.createdAt,
            assessmentCandidateId: c.assessmentCandidateId,
            selected: true,
            eligibilityStatus: 'ELIGIBLE',
            eligibilityReasons: [],
          }));

          return reply.status(200).send({
            totalCount: exportCandidates.length,
            eligibleCount: exportCandidates.length,
            eligibleNewCount: exportCandidates.length,
            eligibleRescheduleCount: 0,
            ineligibleCount: 0,
            candidates: exportCandidates,
            warnings: [],
            actionRequirements: { actionType: 'EXPORT_DATA', requiredFields: [] },
          });
        }

        // Check eligibility (pass actionConfig for action-specific params like minScore)
        const checker = new EligibilityChecker(fastify.prisma);
        const annotatedCandidates = await checker.checkCandidates(candidates, actionType, jobId, actionConfig);

        const eligible = annotatedCandidates.filter((c) => c.eligibilityStatus === 'ELIGIBLE');
        const eligibleReschedule = annotatedCandidates.filter((c) => c.eligibilityStatus === 'ELIGIBLE_RESCHEDULE');
        const ineligible = annotatedCandidates.filter((c) => c.eligibilityStatus === 'INELIGIBLE');
        const warnings = ineligible.map((c) => ({
          candidateId: c.id,
          message: c.eligibilityReasons.join('; '),
        }));

        return reply.status(200).send({
          totalCount: annotatedCandidates.length,
          eligibleCount: eligible.length + eligibleReschedule.length,
          eligibleNewCount: eligible.length,
          eligibleRescheduleCount: eligibleReschedule.length,
          ineligibleCount: ineligible.length,
          candidates: [...eligible, ...eligibleReschedule],
          warnings,
          actionRequirements: EligibilityChecker.getActionRequirements(actionType),
        });
      } catch (error) {
        return reply.status(error.statusCode || 500).send({ error: error.message });
      }
    }
  );
}

export default bulkActionRoutes;
