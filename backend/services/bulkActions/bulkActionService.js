/**
 * Bulk Action Service
 * Core service for creating, managing, and tracking bulk actions.
 * Delegates actual processing to the BullMQ worker.
 */

import { addBulkActionJob } from '../../scripts/queue/queueJobs.js';
import { getLogger } from '../logging/logger.js';
const logger = getLogger('bulkActions', 'bulkActionService');

export class BulkActionService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  /**
   * Create a new bulk action and queue it for processing
   */
  async create({ name, jobId, actionType, candidateIds = [], filterCriteria, actionConfig, organizationId, userId }) {
    // Validate the job belongs to the organization
    const job = await this.prisma.jobs.findFirst({
      where: { id: jobId, organizationId, deletedAt: null },
    });

    if (!job) {
      const error = new Error('Job not found or does not belong to your organization');
      error.statusCode = 404;
      throw error;
    }

    // Resolve candidates from filter criteria if no explicit IDs
    let resolvedIds = candidateIds;
    if ((!resolvedIds || resolvedIds.length === 0) && filterCriteria) {
      resolvedIds = await this._resolveCandidatesByFilter(jobId, organizationId, filterCriteria);
    }

    if (!resolvedIds || resolvedIds.length === 0) {
      const error = new Error('No candidates specified or matched by filter criteria');
      error.statusCode = 400;
      throw error;
    }

    // Create bulk action record
    const bulkAction = await this.prisma.bulkAction.create({
      data: {
        name,
        actionType,
        status: 'PENDING',
        candidateIds: resolvedIds,
        filterCriteria: filterCriteria || undefined,
        actionConfig,
        totalCount: resolvedIds.length,
        jobId,
        organizationId,
        createdBy: userId,
      },
    });

    // Queue for processing
    let bullJob;
    try {
      bullJob = await addBulkActionJob({
        bulkActionId: bulkAction.id,
        actionType: bulkAction.actionType,
        totalCount: resolvedIds.length,
      });
    } catch (queueError) {
      // If queueing fails, mark bulk action as failed
      await this.prisma.bulkAction.update({
        where: { id: bulkAction.id },
        data: { status: 'FAILED', errors: [{ message: 'Failed to queue job: ' + queueError.message }] },
      });
      throw queueError;
    }

    // Update with queue reference
    try {
      const updated = await this.prisma.bulkAction.update({
        where: { id: bulkAction.id },
        data: { status: 'QUEUED', bullJobId: bullJob.id },
        include: {
          job: { select: { id: true, title: true } },
        },
      });

      return {
        id: updated.id,
        status: updated.status,
        totalCount: updated.totalCount,
        bullJobId: updated.bullJobId,
        jobId: updated.jobId,
        jobTitle: updated.job?.title,
      };
    } catch (dbError) {
      // If DB update fails, try to remove the queued job to maintain consistency
      try {
        await bullJob.remove();
      } catch (removeError) {
        logger.error(`[BULK ACTION] Failed to remove job ${bullJob.id} after DB update failure:`, removeError);
      }
      throw dbError;
    }
  }

  /**
   * Get a single bulk action by ID (scoped to organization)
   */
  async getById(id, organizationId) {
    const bulkAction = await this.prisma.bulkAction.findFirst({
      where: { id, organizationId },
      include: {
        job: { select: { id: true, title: true } },
        creator: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    if (!bulkAction) {
      const error = new Error('Bulk action not found');
      error.statusCode = 404;
      throw error;
    }

    return {
      ...bulkAction,
      progress: bulkAction.totalCount > 0
        ? Number(((bulkAction.processedCount / bulkAction.totalCount) * 100).toFixed(2))
        : 0,
    };
  }

  /**
   * List bulk actions with filtering and pagination
   */
  async list({ organizationId, jobId, status, actionType, search, page = 1, limit = 10 }) {
    const where = { organizationId };
    if (jobId) where.jobId = jobId;
    if (status) where.status = status;
    if (actionType) where.actionType = actionType;

    // Search by bulk action name or job title
    if (search && search.trim()) {
      const searchTerm = search.trim();
      where.OR = [
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { job: { title: { contains: searchTerm, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.bulkAction.findMany({
        where,
        include: {
          job: { select: { id: true, title: true } },
          creator: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.bulkAction.count({ where }),
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        progress: item.totalCount > 0
          ? Number(((item.processedCount / item.totalCount) * 100).toFixed(2))
          : 0,
        jobId: item.jobId,
        jobTitle: item.job?.title,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Cancel a bulk action (only if PENDING or QUEUED)
   */
  async cancel(id, organizationId) {
    const bulkAction = await this.prisma.bulkAction.findFirst({
      where: { id, organizationId },
    });

    if (!bulkAction) {
      const error = new Error('Bulk action not found');
      error.statusCode = 404;
      throw error;
    }

    if (!['PENDING', 'QUEUED', 'IN_PROGRESS'].includes(bulkAction.status)) {
      const error = new Error(`Cannot cancel bulk action with status ${bulkAction.status}`);
      error.statusCode = 400;
      throw error;
    }

    const updated = await this.prisma.bulkAction.update({
      where: { id },
      data: { status: 'CANCELLED', completedAt: new Date() },
    });

    return { id: updated.id, status: updated.status };
  }

  /**
   * Resolve candidate IDs from filter criteria
   */
  async _resolveCandidatesByFilter(jobId, organizationId, filters) {
    const where = {
      jobId,
      organizationId,
      deletedAt: null,
    };

    // Stage and status filters — filter by candidateProgress.currentStage
    // Note: filters.currentStage maps to currentStage.stageType (HiringStageType enum)
    // and filters.stageStatus maps to the current stage's status in stageProgressItems
    if (filters.currentStage || filters.stageStatus) {
      if (!where.AND) {
        where.AND = [];
      }

      // Filter by current stage in candidateProgress (the stage the candidate is currently in)
      if (filters.currentStage) {
        where.AND.push({
          candidateProgress: {
            currentStage: {
              stageType: filters.currentStage,
            },
          },
        });
      }

      // If stageStatus is also specified, filter for the current stage's status
      if (filters.stageStatus) {
        where.AND.push({
          candidateProgress: {
            stageProgressItems: {
              some: {
                status: filters.stageStatus,
              },
            },
          },
        });
      }
    }

    // Date filters
    if (filters.appliedAfter || filters.appliedBefore) {
      where.createdAt = {};
      if (filters.appliedAfter) where.createdAt.gte = new Date(filters.appliedAfter);
      if (filters.appliedBefore) where.createdAt.lte = new Date(filters.appliedBefore);
    }

    // Contact filters
    if (filters.hasPhone === true) where.phone = { not: null };
    if (filters.hasPhone === false) where.phone = null;
    if (filters.hasEmail === true) where.email = { not: null };
    if (filters.hasEmail === false) where.email = null;

    // Assessment filter
    if (filters.hasAssessment === true) where.assessmentCandidateId = { not: null };
    if (filters.hasAssessment === false) where.assessmentCandidateId = null;

    let candidates = await this.prisma.jobUser.findMany({
      where,
      select: { id: true },
    });

    // Score-based filters require joining through progress tables
    if (filters.stageScoreMin !== undefined || filters.stageScoreMax !== undefined) {
      const candidateIds = candidates.map((c) => c.id);
      if (candidateIds.length > 0) {
        const scoreWhere = {
          candidateProgress: { jobUserId: { in: candidateIds } },
        };
        if (filters.currentStage) {
          scoreWhere.stageType = filters.currentStage;
        }
        if (filters.stageScoreMin !== undefined) {
          scoreWhere.stageScore = { ...(scoreWhere.stageScore || {}), gte: filters.stageScoreMin };
        }
        if (filters.stageScoreMax !== undefined) {
          scoreWhere.stageScore = { ...(scoreWhere.stageScore || {}), lte: filters.stageScoreMax };
        }

        const matchingStages = await this.prisma.stageProgress.findMany({
          where: scoreWhere,
          select: { candidateProgress: { select: { jobUserId: true } } },
        });

        const scoredIds = new Set(matchingStages.map((s) => s.candidateProgress.jobUserId));
        candidates = candidates.filter((c) => scoredIds.has(c.id));
      }
    }

    return candidates.map((c) => c.id);
  }
}
