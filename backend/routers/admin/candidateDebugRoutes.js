/**
 * Candidate Debug Admin Routes
 * Provides deep visibility into a candidate's pipeline state.
 *
 * Note: In this codebase, candidates are JobUser records (not a separate Candidates model).
 */

import {
  successWithData,
  notFoundError,
  internalServerError,
  badRequestError
} from '../../services/utils/responseHandler.js';

function groupJobUsersByEmail(jobUsers) {
  const grouped = new Map();

  for (const ju of jobUsers) {
    const key = (ju.email || '').toLowerCase();
    if (!grouped.has(key)) {
      grouped.set(key, {
        id: ju.id,
        firstName: ju.firstName,
        lastName: ju.lastName,
        email: ju.email,
        phone: ju.phone,
        jobUsers: []
      });
    }

    grouped.get(key).jobUsers.push({
      id: ju.id,
      jobId: ju.jobId,
      organizationId: ju.organizationId,
      currentStage: ju.currentStage,
      stageStatus: ju.stageStatus,
      job: ju.job
        ? {
            id: ju.job.id,
            title: ju.job.title,
            organization: ju.job.organization || ju.organization || null
          }
        : null
    });
  }

  return Array.from(grouped.values());
}

function mapStageProgress(candidateProgress) {
  if (!candidateProgress?.stageProgressItems?.length) return [];

  return candidateProgress.stageProgressItems.map((sp) => ({
    id: sp.id,
    stage: sp.stage?.stageName || sp.name || sp.stageType,
    stageType: sp.stageType,
    level: sp.stage?.stageOrder ?? null,
    status: sp.status,
    startedAt: sp.startedAt,
    completedAt: sp.completedAt,
    stageScore: sp.stageScore,
    feedbackNotes: sp.feedbackNotes,
    levelAttempts: (sp.attempts || []).map((attempt) => ({
        id: attempt.id,
        levelName: sp.name,
        levelOrder: sp.stage?.stageOrder ?? null,
        status: attempt.status,
        createdAt: attempt.createdAt,
        startedAt: attempt.startedAt,
        completedAt: attempt.completedAt,
        attemptScore: attempt.attemptScore,
        summaryFeedback: attempt.summaryFeedback,
        feedbackNotes: attempt.feedbackNotes
      }))
  }));
}

async function candidateDebugRoutes(fastify) {
  /**
   * POST /api/admin/candidates/search
   * Search candidates (JobUsers) by email.
   *
   * IMPORTANT: Register /search BEFORE /:id/debug so "search" is not captured as an id.
   */
  fastify.post(
    '/search',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'candidates', 'debug'],
        summary: 'Search candidate by email',
        body: {
          type: 'object',
          properties: {
            email: { type: 'string', minLength: 1 }
          },
          required: ['email']
        }
      }
    },
    async (request, reply) => {
      try {
        const email = String(request.body?.email || '').trim();
        if (!email) {
          return badRequestError(reply, 'Email is required');
        }

        const jobUsers = await fastify.prisma.jobUser.findMany({
          where: {
            email: { contains: email, mode: 'insensitive' },
            deletedAt: null
          },
          take: 50,
          orderBy: { updatedAt: 'desc' },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            jobId: true,
            organizationId: true,
            currentStage: true,
            stageStatus: true,
            job: {
              select: {
                id: true,
                title: true,
                organization: { select: { id: true, name: true } }
              }
            },
            organization: { select: { id: true, name: true } }
          }
        });

        return successWithData(reply, groupJobUsersByEmail(jobUsers));
      } catch (error) {
        fastify.log.error(error, 'Failed to search candidates');
        return internalServerError(reply, 'Failed to search candidates');
      }
    }
  );

  /**
   * GET /api/admin/candidates/:id/debug
   * Get full debug state for a JobUser application.
   */
  fastify.get(
    '/:id/debug',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        tags: ['admin', 'candidates', 'debug'],
        summary: 'Get candidate debug state',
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
        const jobUserId = Number(request.params.id);
        if (!Number.isFinite(jobUserId)) {
          return badRequestError(reply, 'Invalid candidate id');
        }

        const jobUser = await fastify.prisma.jobUser.findUnique({
          where: { id: jobUserId },
          include: {
            job: {
              select: {
                id: true,
                title: true,
                organizationId: true,
                organization: { select: { id: true, name: true } }
              }
            },
            organization: { select: { id: true, name: true } },
            candidateProgress: {
              include: {
                currentStage: {
                  select: {
                    id: true,
                    stageName: true,
                    stageOrder: true,
                    stageType: true
                  }
                },
                hiringFlow: {
                  select: { id: true, name: true }
                },
                stageProgressItems: {
                  orderBy: { createdAt: 'asc' },
                  include: {
                    stage: {
                      select: {
                        id: true,
                        stageName: true,
                        stageOrder: true,
                        stageType: true
                      }
                    },
                    attempts: {
                      orderBy: { createdAt: 'asc' }
                    }
                  }
                }
              }
            },
            AnalysisQueue: {
              orderBy: { createdAt: 'desc' },
              take: 10
            }
          }
        });

        if (!jobUser || jobUser.deletedAt) {
          return notFoundError(reply, 'Candidate not found');
        }

        const recentAuditLogs = await fastify.prisma.auditLog.findMany({
          where: {
            entityType: 'CANDIDATE',
            entityId: String(jobUserId)
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            action: true,
            entityType: true,
            status: true,
            errorMessage: true,
            details: true,
            createdAt: true
          }
        });

        const org =
          jobUser.job?.organization ||
          jobUser.organization ||
          null;

        return successWithData(reply, {
          candidate: {
            id: jobUser.id,
            firstName: jobUser.firstName,
            lastName: jobUser.lastName,
            email: jobUser.email,
            phone: jobUser.phone
          },
          job: {
            id: jobUser.job?.id ?? jobUser.jobId,
            title: jobUser.job?.title || 'Unknown job',
            organizationId: jobUser.job?.organizationId ?? jobUser.organizationId,
            organization: org || { id: jobUser.organizationId, name: 'Unknown' }
          },
          jobUser: {
            id: jobUser.id,
            currentStage: jobUser.currentStage,
            currentLevel: jobUser.currentStageIndex,
            overallStatus: jobUser.stageStatus,
            riskStatus: jobUser.riskStatus,
            aiScore: jobUser.jobFitScore ?? jobUser.overAllScore,
            jobFitScore: jobUser.jobFitScore,
            overAllScore: jobUser.overAllScore,
            jobFitReason: jobUser.jobFitReason,
            createdAt: jobUser.createdAt,
            updatedAt: jobUser.updatedAt
          },
          progress: jobUser.candidateProgress
            ? {
                id: jobUser.candidateProgress.id,
                status: jobUser.candidateProgress.status,
                hiringFlow: jobUser.candidateProgress.hiringFlow,
                currentStage: jobUser.candidateProgress.currentStage,
                startedAt: jobUser.candidateProgress.startedAt,
                completedAt: jobUser.candidateProgress.completedAt,
                rejectionReason: jobUser.candidateProgress.rejectionReason,
                overallScore: jobUser.candidateProgress.overallScore
              }
            : null,
          stageProgress: mapStageProgress(jobUser.candidateProgress),
          recentAuditLogs,
          analysisQueue: jobUser.AnalysisQueue || [],
          recentEmails: [],
          sourcingResults: []
        });
      } catch (error) {
        fastify.log.error(error, 'Failed to fetch candidate debug state');
        return internalServerError(reply, 'Failed to fetch candidate debug state');
      }
    }
  );
}

export default candidateDebugRoutes;
