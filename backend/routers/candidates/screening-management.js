import { updateLevelAttemptStatus } from "../../services/utils/attemptService.js";
import {
  successWithData,
  successUpdated,
  badRequestError,
  notFoundError,
  forbiddenError,
  internalServerError,
  paginatedResponse
} from "../../services/utils/responseHandler.js";

/**
 * Screening Management Routes
 * Routes for managing screening stage attempts (reschedule, cancel, list)
 */
export default async function screeningManagementRoutes(fastify) {

  /**
   * GET /api/candidates/screenings
   * Get all screening attempts for the organization with role-based filtering
   */
  fastify.get(
    "/screenings",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const {
          page = "1",
          pageSize = "10",
          jobId,
          candidateId,
          status = 'all',
          sortBy = 'scheduledAt',
          sortOrder = 'asc',
          search,
          scheduledDateTimeFrom, // New filter for date range
          scheduledDateTimeTo     // New filter for date range
        } = request.query;

        // Parse safely
        const parsedPage = parseInt(page, 10) || 1;
        const parsedPageSize = Math.min(parseInt(pageSize, 10) || 10, 100);

        const organizationId = request.user.organizationId;
        // Build base where condition for organization
        let baseWhere = {
          stageProgress: {
              candidateProgress: {
                jobUser: {
                  job: {
                    organizationId: organizationId,
                    deletedAt: null
                  }
                }
              }
            }
        };

        // RBAC data scope filtering (falls back to legacy roles)
        const screeningScope = fastify.getDataScope ? await fastify.getDataScope(request, 'candidates') : null;
        if (screeningScope === 'own') {
          baseWhere.stageProgress.candidateProgress.jobUser.job.OR = [
            { createdBy: request.user.id },
            { assignedTo: request.user.id }
          ];
        } else if (screeningScope !== 'all') {
          // Legacy fallback
          if (!request.userRoles.isMaintainer && !request.userRoles.isCreator) {
            baseWhere.stageProgress.candidateProgress.jobUser.job.createdBy = request.user.id;
          }
        }

        // Add status filter
        if (status && status !== 'all') {
          baseWhere.status = status;
        }

        // Add job filter if provided
        if (jobId) {
          baseWhere.stageProgress.candidateProgress.jobUser.jobId = parseInt(jobId);
        }

        // Add candidate filter if provided
        if (candidateId) {
          baseWhere.stageProgress.candidateProgress.jobUser.id = parseInt(candidateId);
        }

        // Add date range filter for scheduledAt
        if (scheduledDateTimeFrom || scheduledDateTimeTo) {
          baseWhere.scheduledAt = {
            ...(scheduledDateTimeFrom && { gte: new Date(scheduledDateTimeFrom) }),
            ...(scheduledDateTimeTo && { lte: new Date(scheduledDateTimeTo) })
          };
        }

        // Add screening stage filter (using stageType field)
        baseWhere.stageProgress.stage = {
          stageType: 'SCREENING'
        };

        // Add search filter if provided
        if (search && search.trim()) {
          // Search in candidate name, email, job title
          const searchConditions = {
            OR: [
              {
                stageProgress: {
                    candidateProgress: {
                      jobUser: {
                        OR: [
                          { firstName: { contains: search, mode: "insensitive" } },
                          { lastName: { contains: search, mode: "insensitive" } },
                          { email: { contains: search, mode: "insensitive" } },
                          { job: { title: { contains: search, mode: "insensitive" } } }
                        ]
                      }
                    }
                  }
              }
            ]
          };
          baseWhere = {
            AND: [baseWhere, searchConditions]
          };
        }

        const [screenings, total] = await Promise.all([
          fastify.prisma.levelAttempt.findMany({
            where: baseWhere,
            include: {
              stageProgress: {
                    include: {
                      stage: true,
                      candidateProgress: {
                        include: {
                          jobUser: {
                            select: {
                              id: true,
                              firstName: true,
                              lastName: true,
                              email: true,
                              phone: true,
                              jobId: true,
                              job: {
                                select: {
                                  id: true,
                                  title: true,
                                  createdBy: true,
                                  creator: {
                                    select: {
                                      id: true,
                                      firstName: true,
                                      lastName: true,
                                      email: true
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
            },
            orderBy: {
              [sortBy]: sortOrder
            },
            take: parsedPageSize,
            skip: (parsedPage - 1) * parsedPageSize
          }),
          fastify.prisma.levelAttempt.count({ where: baseWhere })
        ]);
        console.log('Fetched Screenings:', screenings);
        console.log('Total Screenings Count:', total);

        const formattedScreenings = screenings.map(screening => {
          const candidate = screening.stageProgress.candidateProgress.jobUser;
          const stage = screening.stageProgress.stage;
          const reschedulingInfo = screening.rawData?.reschedulingInfo || {};

          return {
            id: screening.id,
            candidateId: candidate.id,
            candidateName: `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
            candidateEmail: candidate.email,
            candidatePhone: candidate.phone,
            jobId: candidate.jobId,
            jobTitle: candidate.job?.title,
            jobCreator: candidate.job?.creator ? {
              id: candidate.job.creator.id,
              name: `${candidate.job.creator.firstName || ''} ${candidate.job.creator.lastName || ''}`.trim(),
              email: candidate.job.creator.email
            } : null,
            stageId: stage.id,
            stageName: stage.name,
            stageType: stage.type,
            status: screening.status,
            scheduledAt: screening.scheduledAt,
            startedAt: screening.startedAt,
            completedAt: screening.completedAt,
            duration: screening.duration,
            reschedulingInfo: {
              reason: reschedulingInfo.rescheduleReason || null,
              urgencyLevel: reschedulingInfo.urgencyLevel || 'medium',
              suggestedDate: reschedulingInfo.suggestedDate || null,
              rescheduledBy: reschedulingInfo.rescheduledBy || null,
              rescheduledAt: reschedulingInfo.rescheduledAt || null
            },
            createdAt: screening.createdAt,
            updatedAt: screening.updatedAt
          };
        });
        console.log('Formatted Screenings:', formattedScreenings);
        return paginatedResponse(reply, {
          data: formattedScreenings,
          total,
          page: parsedPage,
          pageSize: parsedPageSize,
          message: "Screenings retrieved successfully"
        });

      } catch (error) {
        console.error('Error fetching screenings:', error);
        return internalServerError(reply, 'Failed to fetch screenings', error.message);
      }
    }
  );

  /**
   * PUT /api/candidates/screenings/:id/reschedule
   * Reschedule a screening attempt
   */
  fastify.put(
    "/screenings/:id/reschedule",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const {
          scheduledDateTime,
          reason,
          urgencyLevel = 'medium',
          suggestedDate
        } = request.body;

        if (!scheduledDateTime) {
          return badRequestError(reply, 'scheduledDateTime is required for rescheduling');
        }

        // Find the screening attempt
        const screening = await fastify.prisma.levelAttempt.findFirst({
          where: {
            id: parseInt(id)
          },
          include: {
            stageProgress: {
                  include: {
                    stage: true,
                    candidateProgress: {
                      include: {
                        jobUser: {
                          include: {
                            job: {
                              include: {
                                organization: true
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
          }
        });

        if (!screening) {
          return notFoundError(reply, 'Screening attempt not found');
        }

        const candidate = screening.stageProgress.candidateProgress.jobUser;
        const organizationId = request.user.organizationId;

        // Check organization access
        if (candidate.job.organizationId !== organizationId) {
          return forbiddenError(reply, 'Access denied to this screening');
        }

        // RBAC data scope check for reschedule action
        const rescheduleScope = fastify.getDataScope ? await fastify.getDataScope(request, 'candidates') : null;
        if (rescheduleScope === 'own') {
          if (candidate.job.createdBy !== request.user.id && candidate.job.assignedTo !== request.user.id) {
            return forbiddenError(reply, 'You can only reschedule screenings for jobs you created or are assigned to');
          }
        } else if (rescheduleScope !== 'all') {
          // Legacy fallback
          if (!request.userRoles.isMaintainer && !request.userRoles.isCreator) {
            if (candidate.job.createdBy !== request.user.id) {
              return forbiddenError(reply, 'You can only reschedule screenings for jobs you created');
            }
          }
        }

        // Check if screening can be rescheduled
        if (!['SCHEDULED', 'FAILED', 'IN_PROGRESS'].includes(screening.status)) {
          return badRequestError(reply, `Screening cannot be rescheduled from ${screening.status} status`);
        }

        // Prepare rescheduling metadata
        const reschedulingInfo = {
          rescheduleReason: reason || 'Rescheduled by user',
          urgencyLevel,
          suggestedDate,
          rescheduledBy: request.user.id,
          rescheduledAt: new Date().toISOString(),
          previousScheduledAt: screening.scheduledAt,
          newScheduledAt: scheduledDateTime
        };

        // Update the screening attempt
        const updatedScreening = await fastify.prisma.levelAttempt.update({
          where: { id: parseInt(id) },
          data: {
            status: 'SCHEDULED',
            scheduledAt: new Date(scheduledDateTime),
            rawData: {
              ...screening.rawData,
              reschedulingInfo,
              rescheduleHistory: [
                ...(screening.rawData?.rescheduleHistory || []),
                {
                  previousDateTime: screening.scheduledAt,
                  newDateTime: scheduledDateTime,
                  reason,
                  rescheduledAt: new Date().toISOString(),
                  rescheduledBy: request.user.id
                }
              ]
            },
            updatedAt: new Date()
          }
        });

        // Create a rescheduling record for analytics
        try {
          await fastify.prisma.candidateRescheduling.create({
            data: {
              candidateId: candidate.id,
              jobId: candidate.jobId,
              organizationId: organizationId,
              previousDateTime: screening.scheduledAt,
              newDateTime: new Date(scheduledDateTime),
              reason: reason || 'Rescheduled by user',
              type: 'SCREENING',
              rescheduledBy: request.user.id
            }
          });
        } catch (reschedulingRecordError) {
          console.warn('Failed to create rescheduling record:', reschedulingRecordError);
          // Continue with the response even if rescheduling record fails
        }

        return successUpdated(reply, {
          id: updatedScreening.id,
          candidateId: candidate.id,
          candidateName: `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
          jobId: candidate.jobId,
          jobTitle: candidate.job?.title,
          previousScheduledAt: screening.scheduledAt,
          newScheduledAt: scheduledDateTime,
          status: updatedScreening.status,
          reason: reason || 'Rescheduled by user'
        }, 'Screening rescheduled successfully');

      } catch (error) {
        console.error('Error rescheduling screening:', error);
        return internalServerError(reply, 'Failed to reschedule screening', error.message);
      }
    }
  );

  /**
   * PUT /api/candidates/screenings/:id/cancel
   * Cancel a screening attempt and associated ElevenLabs call
   */
  fastify.put(
    "/screenings/:id/cancel",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const { reason } = request.body;

        // Find the screening attempt
        const screening = await fastify.prisma.levelAttempt.findFirst({
          where: {
            id: parseInt(id)
          },
          include: {
            stageProgress: {
                  include: {
                    stage: true,
                    candidateProgress: {
                      include: {
                        jobUser: {
                          include: {
                            job: {
                              include: {
                                organization: true
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
          }
        });

        if (!screening) {
          return notFoundError(reply, 'Screening attempt not found');
        }

        const candidate = screening.stageProgress.candidateProgress.jobUser;
        const organizationId = request.user.organizationId;

        // Check organization access
        if (candidate.job.organizationId !== organizationId) {
          return forbiddenError(reply, 'Access denied to this screening');
        }

        // RBAC data scope check for cancel action
        const cancelScope = fastify.getDataScope ? await fastify.getDataScope(request, 'candidates') : null;
        if (cancelScope === 'own') {
          if (candidate.job.createdBy !== request.user.id && candidate.job.assignedTo !== request.user.id) {
            return forbiddenError(reply, 'You can only cancel screenings for jobs you created or are assigned to');
          }
        } else if (cancelScope !== 'all') {
          // Legacy fallback
          if (!request.userRoles.isMaintainer && !request.userRoles.isCreator) {
            if (candidate.job.createdBy !== request.user.id) {
              return forbiddenError(reply, 'You can only cancel screenings for jobs you created');
            }
          }
        }

        // Check if screening can be cancelled
        if (['COMPLETED', 'CANCELED'].includes(screening.status)) {
          return badRequestError(reply, `Screening is already ${screening.status.toLowerCase()}`);
        }

        // Update level attempt status using the service
        await updateLevelAttemptStatus(
          fastify.prisma,
          parseInt(id),
          'CANCELED',
          {
            reason: reason || 'Cancelled by user',
            cancelledBy: request.user.id,
            cancelledAt: new Date().toISOString(),
          }
        );

        return successUpdated(reply, {
          id: parseInt(id),
          candidateId: candidate.id,
          candidateName: `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
          jobId: candidate.jobId,
          jobTitle: candidate.job?.title,
          status: 'CANCELED',
          reason: reason || 'Cancelled by user',
          elevenLabsCancelled,
          ...(elevenLabsError && { elevenLabsError })
        }, 'Screening cancelled successfully');

      } catch (error) {
        console.error('Error cancelling screening:', error);
        return internalServerError(reply, 'Failed to cancel screening', error.message);
      }
    }
  );

  /**
   * PUT /api/candidates/scheduled-calls/:attemptId/cancel
   * Cancel a scheduled call (SCHEDULED status attempts)
   * This cancels both the levelAttempt and the associated BullMQ delayed job
   */
  fastify.put(
    "/scheduled-calls/:attemptId/cancel",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],

    },
    async (request, reply) => {
      try {
        const { attemptId } = request.params;
        const { reason } = request.body || {};
        const organizationId = request.user.organizationId;

        // Find the scheduled attempt with all necessary relations
        const attempt = await fastify.prisma.levelAttempt.findFirst({
          where: {
            id: parseInt(attemptId)
            // No status filter here – we check status explicitly below
          },
          include: {
            stageProgress: {
                  include: {
                    stage: true,
                    candidateProgress: {
                      include: {
                        jobUser: {
                          include: {
                            user: {
                              select: {
                                firstName: true,
                                lastName: true,
                                email: true
                              }
                            },
                            job: {
                              select: {
                                id: true,
                                title: true,
                                organizationId: true,
                                createdBy: true
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
          }
        });

        if (!attempt) {
          return notFoundError(reply, 'Scheduled call not found');
        }

        // Guard: already canceled – return a clear message instead of a cryptic not-found
        if (attempt.status === 'CANCELED') {
          return badRequestError(reply, 'This call has already been canceled');
        }

        // Guard: only SCHEDULED attempts can be canceled via this route
        if (attempt.status !== 'SCHEDULED') {
          return badRequestError(reply, `Call cannot be canceled from '${attempt.status}' status`);
        }

        const candidate = attempt.stageProgress.candidateProgress.jobUser;

        // Check organization access
        if (candidate.job.organizationId !== organizationId) {
          return forbiddenError(reply, 'Access denied to this scheduled call');
        }

        // RBAC data scope check for cancel-call action
        const cancelCallScope = fastify.getDataScope ? await fastify.getDataScope(request, 'candidates') : null;
        if (cancelCallScope === 'own') {
          if (candidate.job.createdBy !== request.user.id && candidate.job.assignedTo !== request.user.id) {
            return forbiddenError(reply, 'You can only cancel scheduled calls for jobs you created or are assigned to');
          }
        } else if (cancelCallScope !== 'all') {
          // Legacy fallback
          if (!request.userRoles.isMaintainer && !request.userRoles.isCreator) {
            if (candidate.job.createdBy !== request.user.id) {
              return forbiddenError(reply, 'You can only cancel scheduled calls for jobs you created');
            }
          }
        }

        // Cancel the BullMQ delayed job using AnalysisQueue
        let queueJobCancelled = false;
        let bullJobId = null;

        try {
          // Find the AnalysisQueue entry for this attempt
          const analysisEntry = await fastify.prisma.analysisQueue.findFirst({
            where: {
              attemptId: parseInt(attemptId),
              type: 'SCREENING_ANALYSIS',
              status: 'PENDING'
            }
          });

          if (analysisEntry && analysisEntry.bullJobId) {
            bullJobId = analysisEntry.bullJobId;
            console.log(`[CANCEL CALL] Found bullJobId ${bullJobId} for attempt ${attemptId}`);

            // Use the cancelCallInitiationJob function
            const { cancelCallInitiationJob } = await import('../../scripts/bullQueueService.js');
            const cancellationResult = await cancelCallInitiationJob(
              bullJobId,
              fastify.prisma,
              reason || 'Scheduled call cancelled by user'
            );

            queueJobCancelled = cancellationResult.success;

            if (cancellationResult.success) {
              console.log(`[CANCEL CALL] Successfully cancelled BullMQ job ${bullJobId} and updated AnalysisQueue`);
            } else {
              console.warn(`[CANCEL CALL] Failed to cancel BullMQ job: ${cancellationResult.error}`);
            }
          } else {
            console.log(`[CANCEL CALL] No pending AnalysisQueue entry found for attempt ${attemptId}`);
          }
        } catch (queueError) {
          console.error(`[CANCEL CALL] Error cancelling BullMQ job:`, queueError);
          // Continue even if queue job removal fails
        }

        // Update the attempt status to CANCELLED
        await updateLevelAttemptStatus(
          fastify.prisma,
          parseInt(attemptId),
          'CANCELED',
          {
            reason: reason || 'Scheduled call cancelled by user',
            cancelledBy: request.user.id,
            cancelledAt: new Date().toISOString(),
            queueJobCancelled: queueJobCancelled
          }
        );

        // Update rescheduling record if exists
        try {
          const reschedulingRecord = await fastify.prisma.candidateRescheduling.findFirst({
            where: {
              scheduledAttemptId: parseInt(attemptId),
              status: 'SCHEDULED'
            }
          });

          if (reschedulingRecord) {
            await fastify.prisma.candidateRescheduling.update({
              where: { id: reschedulingRecord.id },
              data: {
                status: 'CANCELLED',
                notes: `${reschedulingRecord.notes || ''}\nCancelled: ${reason || 'Cancelled by user'}`
              }
            });
          }
        } catch (rescheduleError) {
          console.error('[CANCEL CALL] Failed to update rescheduling record:', rescheduleError);
          // Continue even if rescheduling record update fails
        }

        // Add feedback for the cancelled attempt
        try {
          const { updateAttemptFeedback } = await import('../../services/utils/feedbackMessages.js');
          const workflowType = attempt.stageProgress?.candidateProgress?.currentStage === 'SCREENING' ? 'SCREENING' : 'INTERVIEW';

          await updateAttemptFeedback(fastify.prisma, parseInt(attemptId), workflowType, 'CANCELLED', {
            message: `The scheduled ${workflowType.toLowerCase()} call has been cancelled. ${reason ? `Reason: ${reason}` : ''}`
          });
        } catch (feedbackError) {
          console.error('[CANCEL CALL] Failed to update feedback:', feedbackError);
          // Continue even if feedback update fails
        }

        return successUpdated(reply, {
          attemptId: parseInt(attemptId),
          candidateId: candidate.id,
          candidateName: `${candidate.user?.firstName || ''} ${candidate.user?.lastName || ''}`.trim(),
          jobId: candidate.jobId,
          jobTitle: candidate.job?.title,
          scheduledAt: attempt.scheduledAt?.toISOString(),
          status: 'CANCELLED',
          reason: reason || 'Scheduled call cancelled by user',
          queueJobCancelled: queueJobCancelled,
          bullJobId: bullJobId
        }, 'Scheduled call cancelled successfully');

      } catch (error) {
        console.error('[CANCEL CALL] Error cancelling scheduled call:', error);
        return internalServerError(reply, 'Failed to cancel scheduled call', error.message);
      }
    }
  );

  /**
   * GET /screenings/attempt/:id/transcript
   * Get transcript for a screening attempt
   */
  fastify.get(
    "/screenings/attempt/:id/transcript",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;

        const screening = await fastify.prisma.levelAttempt.findFirst({
          where: {
            id: parseInt(id),
          },
          include: {
            stageProgress: {
                  include: {
                    stage: true,
                    candidateProgress: {
                      include: {
                        jobUser: {
                          select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                            jobId: true,
                            job: {
                              select: {
                                id: true,
                                title: true,
                                organizationId: true,
                                createdBy: true,
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
          },
        });

        if (!screening) {
          return notFoundError(reply, "Screening attempt not found");
        }

        const candidate =
          screening.stageProgress.candidateProgress.jobUser;
        const organizationId = request.user.organizationId;

        if (candidate.job.organizationId !== organizationId) {
          return forbiddenError(reply, "Access denied to this screening");
        }

        // RBAC data scope check (falls back to legacy roles)
        const transcriptScope = fastify.getDataScope ? await fastify.getDataScope(request, 'jobs') : null;
        const hasFullAccess = transcriptScope === 'all' || request.userRoles.isMaintainer || request.userRoles.isCreator;

        if (!hasFullAccess) {
          if (candidate.job.createdBy !== request.user.id) {
            return forbiddenError(
              reply,
              "You can only access transcripts for jobs you created",
            );
          }
        }

        let transcriptData = screening.rawData?.transcript || [];

        // Parse JSON string if transcript is stored as string
        if (typeof transcriptData === "string") {
          try {
            transcriptData = JSON.parse(transcriptData);
          } catch (parseError) {
            console.error("Failed to parse screening transcript:", parseError);
            transcriptData = [];
          }
        }

        // Map fields to frontend expected format: role -> speaker, time_in_call_secs -> timestamp
        const transcript = Array.isArray(transcriptData)
          ? transcriptData.map((item) => ({
              speaker: item.role === "user" ? "Candidate" : "AI Agent",
              message: item.message,
              timestamp: item.time_in_call_secs != null
                ? `${Math.floor(item.time_in_call_secs / 60)}:${String(item.time_in_call_secs % 60).padStart(2, "0")}`
                : null,
              interrupted: item.interrupted,
            }))
          : [];

        return successWithData(
          reply,
          {
            id: screening.id,
            candidateId: candidate.id,
            candidateName:
              `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim(),
            candidateEmail: candidate.email,
            jobId: candidate.jobId,
            jobTitle: candidate.job?.title,
            status: screening.status,
            scheduledAt: screening.scheduledAt,
            startedAt: screening.startedAt,
            completedAt: screening.completedAt,
            duration: screening.duration,
            transcript,
          },
          "Transcript retrieved successfully",
        );
      } catch (error) {
        console.error("Error fetching screening transcript:", error);
        return internalServerError(
          reply,
          "Failed to fetch screening transcript",
          error.message,
        );
      }
    },
  );

  /**
   * GET /screenings/attempt/:id/recording
   * Get audio recording for a screening attempt from ElevenLabs
   */
  fastify.get(
    "/screenings/attempt/:id/recording",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;

        const screening = await fastify.prisma.levelAttempt.findFirst({
          where: {
            id: parseInt(id),
          },
          include: {
            stageProgress: {
                  include: {
                    candidateProgress: {
                      include: {
                        jobUser: {
                          select: {
                            id: true,
                            jobId: true,
                            job: {
                              select: {
                                organizationId: true,
                                createdBy: true,
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
          },
        });

        if (!screening) {
          return notFoundError(reply, "Screening attempt not found");
        }

        const candidate =
          screening.stageProgress.candidateProgress.jobUser;

        if (candidate.job.organizationId !== request.user.organizationId) {
          return forbiddenError(reply, "Access denied to this screening");
        }

        // RBAC data scope check
        const scope = fastify.getDataScope ? await fastify.getDataScope(request, 'jobs') : null;
        const hasFullAccess = scope === 'all' || request.userRoles.isMaintainer || request.userRoles.isCreator;

        if (!hasFullAccess) {
          if (candidate.job.createdBy !== request.user.id) {
            return forbiddenError(reply, "You can only access recordings for jobs you created");
          }
        }

        // Get conversation_id from attempt metadata
        const conversationId = screening.metaData?.conversation_id;

        if (!conversationId) {
          return successWithData(reply, {
            available: false,
            reason: "no_conversation",
            message: "No call recording is available for this screening. The call may not have been initiated.",
          });
        }

        const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
        if (!elevenLabsApiKey) {
          return successWithData(reply, {
            available: false,
            reason: "not_configured",
            message: "Audio recording service is not configured.",
          });
        }

        // First, check conversation details to see if audio is available
        let conversationData;
        try {
          const convResponse = await fetch(
            `https://api.elevenlabs.io/v1/convai/conversations/${conversationId}`,
            {
              method: 'GET',
              headers: {
                'xi-api-key': elevenLabsApiKey,
              },
            }
          );

          if (!convResponse.ok) {
            if (convResponse.status === 404) {
              return successWithData(reply, {
                available: false,
                reason: "not_found",
                message: "The conversation recording was not found. It may have been deleted.",
              });
            }
            throw new Error(`ElevenLabs API error: ${convResponse.status}`);
          }

          conversationData = await convResponse.json();
        } catch (apiError) {
          console.error("Error fetching conversation details from ElevenLabs:", apiError.message);
          return successWithData(reply, {
            available: false,
            reason: "api_error",
            message: "Unable to retrieve recording information. Please try again later.",
          });
        }

        // Check if audio has been deleted
        const deletionSettings = conversationData.metadata?.deletion_settings;
        const audioDeletedAt = deletionSettings?.deleted_audio_at_time_unix_secs;

        if (audioDeletedAt) {
          return successWithData(reply, {
            available: false,
            reason: "deleted",
            message: "The audio recording has been deleted and is no longer available.",
            deletedAt: new Date(audioDeletedAt * 1000).toISOString(),
          });
        }

        if (!conversationData.has_audio) {
          return successWithData(reply, {
            available: false,
            reason: "no_audio",
            message: "No audio recording is available for this screening call.",
          });
        }

        // Build the audio URL — streamed through our backend to avoid exposing API key
        const audioUrl = `/candidates/screenings/attempt/${id}/recording/audio`;

        // Calculate audio expiry info from deletion_settings
        const deletionTime = deletionSettings?.deletion_time_unix_secs;
        const deleteAudio = deletionSettings?.delete_audio;
        let expiresAt = null;

        if (deleteAudio && deletionTime) {
          expiresAt = new Date(deletionTime * 1000).toISOString();
        }

        const callDuration = conversationData.metadata?.call_duration_secs;
        const startTime = conversationData.metadata?.start_time_unix_secs;

        return successWithData(reply, {
          available: true,
          audioUrl,
          expiresAt,
          conversationId,
          callDuration,
          startedAt: startTime ? new Date(startTime * 1000).toISOString() : null,
          hasUserAudio: conversationData.has_user_audio || false,
          hasResponseAudio: conversationData.has_response_audio || false,
        }, "Recording information retrieved successfully");
      } catch (error) {
        console.error("Error fetching screening recording:", error);
        return internalServerError(reply, "Failed to fetch screening recording", error.message);
      }
    },
  );

  /**
   * GET /screenings/attempt/:id/recording/audio
   * Proxy the actual audio file from ElevenLabs (avoids exposing API key to frontend)
   */
  fastify.get(
    "/screenings/attempt/:id/recording/audio",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;

        // Verify access
        const screening = await fastify.prisma.levelAttempt.findFirst({
          where: { id: parseInt(id) },
          select: {
            metaData: true,
            stageProgress: {
                  select: {
                    candidateProgress: {
                      select: {
                        jobUser: {
                          select: {
                            job: {
                              select: {
                                organizationId: true,
                                createdBy: true,
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
          },
        });

        if (!screening) {
          return reply.status(404).send({ error: "Not found" });
        }

        const orgId = screening.stageProgress.candidateProgress.jobUser.job.organizationId;
        if (orgId !== request.user.organizationId) {
          return reply.status(403).send({ error: "Access denied" });
        }

        const conversationId = screening.metaData?.conversation_id;
        if (!conversationId) {
          return reply.status(404).send({ error: "No recording available" });
        }

        const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
        const audioResponse = await fetch(
          `https://api.elevenlabs.io/v1/convai/conversations/${conversationId}/audio`,
          {
            method: 'GET',
            headers: {
              'xi-api-key': elevenLabsApiKey,
            },
          }
        );

        if (!audioResponse.ok) {
          if (audioResponse.status === 404) {
            return reply.status(404).send({ error: "Audio not found or has been deleted" });
          }
          return reply.status(audioResponse.status).send({ error: "Failed to fetch audio" });
        }

        const contentType = audioResponse.headers.get('content-type') || 'audio/mpeg';
        const contentLength = audioResponse.headers.get('content-length');

        reply.header('Content-Type', contentType);
        if (contentLength) {
          reply.header('Content-Length', contentLength);
        }
        reply.header('Cache-Control', 'private, max-age=3600');

        return reply.send(audioResponse.body);
      } catch (error) {
        console.error("Error streaming screening audio:", error);
        return reply.status(500).send({ error: "Failed to stream audio" });
      }
    },
  );
}
