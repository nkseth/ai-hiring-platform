import { 
  triggerScheduledAttemptSchema, 
  listScheduledAttemptsSchema, 
  reschedulingAnalyticsSchema 
} from './reschedulingSchemas.js';

/**
 * Rescheduling Management Routes
 * Admin endpoints for managing rescheduled screening calls
 */
async function reschedulingRoutes(fastify, options) {

  /**
   * POST /api/admin/rescheduling/attempts/:attemptId/trigger
   * Manually trigger a scheduled screening call attempt
   */
  fastify.post('/rescheduling/attempts/:attemptId/trigger', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
    schema: triggerScheduledAttemptSchema
  }, async (request, reply) => {
    try {
      const attemptId = parseInt(request.params.attemptId);

      // Find the scheduled attempt
      const scheduledAttempt = await fastify.prisma.levelAttempt.findUnique({
        where: { id: attemptId },
        include: {
          stageProgress: {
                include: {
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

      if (!scheduledAttempt) {
        return reply.status(404).send({
          success: false,
          message: 'Scheduled attempt not found'
        });
      }

      if (scheduledAttempt.status !== 'SCHEDULED') {
        return reply.status(400).send({
          success: false,
          message: `Attempt is not in SCHEDULED status (current: ${scheduledAttempt.status})`
        });
      }

      const candidate = scheduledAttempt.stageProgress.candidateProgress.jobUser;
      
      if (!candidate.phone) {
        return reply.status(400).send({
          success: false,
          message: 'Candidate phone number not found'
        });
      }

      // Use the existing call initialization logic
      const XI_API_KEY = process.env.ELEVENLABS_API_KEY;
      const agent_id = process.env.ELEVENLABS_AGENT_ID;
      const agent_phone_number_id = process.env.ELEVENLABS_PHONE_NUMBER_ID;
      if (!XI_API_KEY || !agent_id || !agent_phone_number_id) {
        return reply.status(500).send({
          success: false,
          message: 'ElevenLabs is not configured (ELEVENLABS_API_KEY / ELEVENLABS_AGENT_ID / ELEVENLABS_PHONE_NUMBER_ID)'
        });
      }

      // Update attempt status to IN_PROGRESS
      await fastify.prisma.levelAttempt.update({
        where: { id: attemptId },
        data: { 
          status: 'IN_PROGRESS',
          startedAt: new Date()
        }
      });

      // Make request to ElevenLabs
      const elevenLabsResponse = await fetch('https://api.elevenlabs.io/v1/convai/twilio/outbound-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': XI_API_KEY
        },
        body: JSON.stringify({
          agent_id,
          agent_phone_number_id,
          to_number: candidate.phone,
          conversation_initiation_client_data: {
            dynamic_variables: {
              name: candidate.job?.organization?.name || 'Unknown Organization',
              candidate: candidate.firstName || 'Candidate',
              attemptId: attemptId,
              candidateId: candidate.id,
              jobId: candidate.job?.id || candidate.jobId,
              organizationId: candidate.job?.organization?.id,
              job_info: JSON.stringify({
                ...candidate.job
              })
            }
          }
        })
      });

      const elevenLabsData = await elevenLabsResponse.json();
      
      if (!elevenLabsResponse.ok || !elevenLabsData.success) {
        // Revert attempt status if call initiation fails
        await fastify.prisma.levelAttempt.update({
          where: { id: attemptId },
          data: { status: 'SCHEDULED' ,
            summaryFeedback: `Call failed to initiate. Reason: ${elevenLabsData.message || 'Unknown error'}`,
            metadata: {
            success: elevenLabsData.success,
            message: elevenLabsData.message,
            conversation_id: elevenLabsData.conversation_id,
            callSid: elevenLabsData.callSid
          },
          }
        });

        return reply.status(502).send({
          success: false,
          message: 'Failed to initiate call with ElevenLabs',
          error: elevenLabsData.message || 'Unknown error'
        });
      }

      // Update attempt with ElevenLabs response metadata
      await fastify.prisma.levelAttempt.update({
        where: { id: attemptId },
        data: {
          metadata: {
         
              success: elevenLabsData.success,
              message: elevenLabsData.message,
              conversation_id: elevenLabsData.conversation_id,
              callSid: elevenLabsData.callSid,
            callInitiatedAt: new Date().toISOString()
          }
        }
      });

      return reply.send({
        success: true,
        message: 'Scheduled screening call initiated successfully',
        callDetails: {
          attemptId: attemptId,
          candidateId: candidate.id,
          jobId: candidate.jobId,
          conversationId: elevenLabsData.conversation_id,
          callSid: elevenLabsData.callSid
        }
      });

    } catch (error) {
      console.error('Error triggering scheduled attempt:', error);
      return reply.status(500).send({
        success: false,
        message: 'Failed to trigger scheduled attempt',
        error: error.message
      });
    }
  });

  /**
   * GET /api/admin/rescheduling/attempts
   * List all scheduled screening attempts
   */
  fastify.get('/rescheduling/attempts', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
    schema: listScheduledAttemptsSchema
  }, async (request, reply) => {
    try {
      const { limit = 20, offset = 0, jobId, candidateId, status } = request.query;

      // Build filter conditions
      const where = {
        status: status || 'SCHEDULED'
      };

      if (jobId) {
        where.stageProgress = {
          stageProgress: {
            candidateProgress: {
              jobUser: {
                jobId: jobId
              }
            }
          }
        };
      }

      if (candidateId) {
        where.stageProgress = {
          ...where.stageProgress,
          stageProgress: {
            ...where.stageProgress,
            candidateProgress: {
              ...where.stageProgress?.candidateProgress,
              jobUser: {
                ...where.stageProgress?.candidateProgress?.jobUser,
                id: candidateId
              }
            }
          }
        };
      }

      const [attempts, total] = await Promise.all([
        fastify.prisma.levelAttempt.findMany({
          where,
          include: {
            stageProgress: {
                  include: {
                    candidateProgress: {
                      include: {
                        jobUser: {
                          select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                            jobId: true
                          }
                        }
                      }
                    }
                  }
                }
          },
          orderBy: { scheduledAt: 'asc' },
          take: limit,
          skip: offset
        }),
        fastify.prisma.levelAttempt.count({ where })
      ]);

      const formattedAttempts = attempts.map(attempt => {
        const candidate = attempt.stageProgress.candidateProgress.jobUser;
        const reschedulingInfo = attempt.rawData?.reschedulingInfo || {};
        
        return {
          id: attempt.id,
          candidateId: candidate.id,
          candidateName: `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
          candidateEmail: candidate.email,
          jobId: candidate.jobId,
          scheduledAt: attempt.scheduledAt,
          status: attempt.status,
          reschedulingReason: reschedulingInfo.rescheduleReason || 'No reason provided',
          urgencyLevel: reschedulingInfo.urgencyLevel || 'medium',
          suggestedDate: reschedulingInfo.suggestedDate || null,
          createdAt: attempt.createdAt
        };
      });

      return reply.send({
        success: true,
        data: formattedAttempts,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total
        }
      });

    } catch (error) {
      console.error('Error listing scheduled attempts:', error);
      return reply.status(500).send({
        success: false,
        message: 'Failed to list scheduled attempts',
        error: error.message
      });
    }
  });

  /**
   * GET /api/admin/rescheduling/analytics
   * Get rescheduling analytics and insights
   */
  fastify.get('/rescheduling/analytics', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
    schema: reschedulingAnalyticsSchema
  }, async (request, reply) => {
    try {
      const { startDate, endDate, jobId } = request.query;

      // Build date filter
      const dateFilter = {};
      if (startDate) {
        dateFilter.gte = new Date(startDate);
      }
      if (endDate) {
        dateFilter.lte = new Date(endDate);
      }

      // Build base where condition
      const baseWhere = {
        ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
      };

      if (jobId) {
        baseWhere.stageProgress = {
          stageProgress: {
            candidateProgress: {
              jobUser: {
                jobId: jobId
              }
            }
          }
        };
      }

      // Get rescheduling statistics
      const [
        totalRescheduled,
        totalScheduled,
        completedScheduled,
        reschedulingRecords
      ] = await Promise.all([
        // Total rescheduled attempts
        fastify.prisma.levelAttempt.count({
          where: {
            ...baseWhere,
            status: 'RESCHEDULED'
          }
        }),
        // Total scheduled attempts
        fastify.prisma.levelAttempt.count({
          where: {
            ...baseWhere,
            status: 'SCHEDULED'
          }
        }),
        // Completed scheduled attempts (originally rescheduled)
        fastify.prisma.levelAttempt.count({
          where: {
            ...baseWhere,
            status: 'COMPLETED',
            rawData: {
              path: ['originalAttemptId'],
              not: null
            }
          }
        }),
        // Get rescheduling records for reasons analysis
        fastify.prisma.candidateRescheduling.findMany({
          where: {
            ...(jobId && { jobId }),
            ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
          },
          select: {
            reason: true
          }
        })
      ]);

      // Calculate completion rate
      const totalScheduledEver = totalScheduled + completedScheduled;
      const completionRate = totalScheduledEver > 0 
        ? Math.round((completedScheduled / totalScheduledEver) * 100) 
        : 0;

      // Analyze common reasons
      const reasonCounts = {};
      reschedulingRecords.forEach(record => {
        const reason = record.reason || 'No reason provided';
        reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
      });

      const commonReasons = Object.entries(reasonCounts)
        .map(([reason, count]) => ({ reason, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5); // Top 5 reasons

      return reply.send({
        success: true,
        analytics: {
          totalRescheduled,
          totalScheduled,
          completionRate,
          commonReasons,
          dateRange: {
            startDate,
            endDate
          },
          ...(jobId && { jobId })
        }
      });

    } catch (error) {
      console.error('Error getting rescheduling analytics:', error);
      return reply.status(500).send({
        success: false,
        message: 'Failed to get rescheduling analytics',
        error: error.message
      });
    }
  });
}

export default reschedulingRoutes;
