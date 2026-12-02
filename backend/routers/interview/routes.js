import googleInterviewRoutes from "./google-interview.js";
import manualInterviewRoutes from "./manual-interview.js";
import azureInterviewRoutes from "./azure-interview.js";
import { fetchTranscriptMetadata, downloadTranscriptData } from "../../services/interview/interviewHelpers.js";
import { processRecallWebhookEvent } from "../../services/interview/recallWebhookProcessor.js";

export default async function interviewRoutes(fastify) {
  // GET ALL INTERVIEWS (MANUAL AND GOOGLE) WITH PAGINATION AND FILTERS
  fastify.get(
    "/interviews",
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
          status = "all",
          interviewType,
          jobId,
          search,
          scheduledDateTimeFrom, // New filter for date range
          scheduledDateTimeTo,   // New filter for date range
          sortBy = "createdAt", // Default sorting field
          sortOrder = "desc"    // Default sorting order
        } = request.query;

        console.log("scheduledDateTimeFrom:", scheduledDateTimeFrom);
        console.log("scheduledDateTimeTo:", scheduledDateTimeTo);

        // Parse safely
        const parsedPage = parseInt(page, 10) || 1;
        const parsedpageSize = Math.min(parseInt(pageSize, 10) || 10, 100);

        const whereClause = {
          createdBy: request.user.id,
          organizationId: request.user.organizationId,
          // Date range filter for scheduledDateTime
          ...((scheduledDateTimeFrom || scheduledDateTimeTo) && {
            scheduledDateTime: {
              ...(scheduledDateTimeFrom && { gte: new Date(scheduledDateTimeFrom).toISOString() }),
              ...(scheduledDateTimeTo && { lte: new Date(scheduledDateTimeTo).toISOString() }),
            },
          }),
        };

        // Status filter
        if (status && status !== "all") {
          whereClause.status = status;
        }

        // Interview interviewType filter
        if (interviewType && interviewType !== "all") {
          whereClause.interviewType = interviewType;
        }

        // Job filter
        if (jobId) {
          whereClause.jobId = Number(jobId);
        }

        // Candidate search filter
        if (search && search.trim()) {
          whereClause.OR = [
            { candidateName: { contains: search, mode: "insensitive" } },
            { candidateEmail: { contains: search, mode: "insensitive" } },
            { jobTitle: { contains: search, mode: "insensitive" } },
          ];
        }

        // Optimized query: Get interviews and count in parallel
        const [interviews, totalCount] = await Promise.all([
          fastify.prisma.candidateInterview.findMany({
            where: whereClause,
            orderBy: { [sortBy]: sortOrder }, // Apply sorting
            skip: (parsedPage - 1) * parsedpageSize,
            take: parsedpageSize,
          }),
          fastify.prisma.candidateInterview.count({
            where: whereClause,
          }),
        ]);

        return reply.send({
          success: true,
          data: {
            interviews,
            pagination: {
              page: parsedPage,
              pageSize: parsedpageSize,
              total: totalCount,
              pages: Math.ceil(totalCount / parsedpageSize),
            },
          },
        });
      } catch (error) {
        console.error("Error fetching interviews:", error);
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch interviews",
          details: error.message,
        });
      }
    }
  );

  await manualInterviewRoutes(fastify);
  await googleInterviewRoutes(fastify);
  await azureInterviewRoutes(fastify);

  // RESCHEDULE INTERVIEW BY ATTEMPT ID
  // ⚠️ DEPRECATED/UNSAFE: This generic route does NOT update Google Calendar or Outlook events.
  // For calendar-backed interviews, use the provider-specific routes instead:
  //   - Google: PUT /google-interviews/:id/reschedule
  //   - Microsoft: PUT /microsoft-interviews/:id/reschedule
  // Using this route will update DB + bot + emails but leave the calendar event at the old time.
  fastify.put(
    "/attempt/:attemptId/reschedule",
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
        const { scheduledDateTime, endDateTime, meetLink, participantEmails, reason } = request.body;

        // Find the level attempt with its metadata
        const levelAttempt = await fastify.prisma.levelAttempt.findFirst({
          where: {
            id: parseInt(attemptId),
            stageProgress: {
                candidateProgress: {
                  jobUser: {
                    job: {
                      organizationId: request.user.organizationId,
                    }
                  }
                }
              }
          },
        });

        if (!levelAttempt) {
          return reply.status(404).send({
            success: false,
            error: "Interview attempt not found or access denied",
          });
        }

        // Extract interview details from metadata
        const metadata = levelAttempt.metaData;
        const interviewType = metadata?.interviewType || metadata?.platform;
        const candidateInterviewId = metadata?.candidateInterviewRecord?.candidateInterviewId;

        if (!candidateInterviewId) {
          return reply.status(400).send({
            success: false,
            error: "No interview record found in attempt metadata",
          });
        }

        // Import services once at the beginning
        const { sendRescheduleCandidateEmail, sendRescheduleParticipantEmail } = await import('../../services/communication/emails/interview-emails.js');
        const { createInterviewBot, deleteBot } = await import('../../services/interview/recallBotService.js');

        // Fetch all required data in parallel for better performance
        const [existingInterview, organization] = await Promise.all([
          fastify.prisma.candidateInterview.findFirst({
            where: {
              id: parseInt(candidateInterviewId),
              organizationId: request.user.organizationId,
            },
          }),
          fastify.prisma.organizations.findUnique({
            where: { id: request.user.organizationId },
            select: { timezone: true }
          })
        ]);

        if (!existingInterview) {
          return reply.status(404).send({
            success: false,
            error: "Interview not found or access denied",
          });
        }

        // Fetch job and candidate in parallel
        const [job, candidate] = await Promise.all([
          fastify.prisma.jobs.findFirst({
            where: {
              id: existingInterview.jobId,
              deletedAt: null,
            },
            select: { id: true, title: true }
          }),
          fastify.prisma.jobUser.findFirst({
            where: {
              id: existingInterview.candidateId,
              jobId: existingInterview.jobId
            },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          })
        ]);

        // Handle participants list
        let finalParticipantEmails = existingInterview.participantEmails || [];
        if (participantEmails && participantEmails.length > 0) {
          const existingEmails = new Set(finalParticipantEmails);
          participantEmails.forEach(email => {
            if (email && !existingEmails.has(email)) {
              finalParticipantEmails.push(email);
            }
          });
        }

        // Prepare metadata updates
        const currentTime = new Date().toISOString();
        const updatedAttemptMetadata = {
          ...metadata,
          rescheduledAt: currentTime,
          rescheduledBy: request.user.id,
          rescheduleReason: reason,
          rescheduleDetails: {
            previousDateTime: existingInterview.metadata?.scheduledDateTime,
            newDateTime: scheduledDateTime,
            previousEndDateTime: existingInterview.metadata?.endDateTime,
            newEndDateTime: endDateTime,
            previousMeetLink: existingInterview.metadata?.meetLink,
            newMeetLink: meetLink,
            previousParticipants: existingInterview.metadata?.participantEmails || existingInterview.participantEmails,
            newParticipants: finalParticipantEmails,
            rescheduledAt: currentTime,
          }
        };

        const updatedInterviewMetadata = {
          ...existingInterview.metadata,
          ...(scheduledDateTime && { scheduledDateTime }),
          ...(endDateTime && {
            endDateTime,
            duration: Math.round((new Date(endDateTime) - new Date(scheduledDateTime || existingInterview.metadata?.scheduledDateTime)) / (1000 * 60))
          }),
          ...(meetLink && { meetLink }),
          participantEmails: finalParticipantEmails,
          title: `${existingInterview.metadata?.title || 'Interview'} - Rescheduled`,
          timezone: organization?.timezone || existingInterview.timezone || 'UTC',
          rescheduleHistory: [
            ...(existingInterview.metadata?.rescheduleHistory || []),
            {
              previousDateTime: existingInterview.metadata?.scheduledDateTime,
              newDateTime: scheduledDateTime,
              previousEndDateTime: existingInterview.metadata?.endDateTime,
              newEndDateTime: endDateTime,
              previousMeetLink: existingInterview.metadata?.meetLink,
              newMeetLink: meetLink,
              previousParticipants: existingInterview.metadata?.participantEmails || existingInterview.participantEmails,
              newParticipants: finalParticipantEmails,
              reason,
              rescheduledAt: currentTime,
              rescheduledBy: request.user.id
            }
          ]
        };

        // Handle bot management and database updates in parallel
        let botUpdateResult = null;
        const updates = [];

        // Add level attempt update
        updates.push(
          fastify.prisma.levelAttempt.update({
            where: { id: parseInt(attemptId) },
            data: {
              status: 'RESCHEDULED',
              metaData: updatedAttemptMetadata,
            }
          })
        );

        // Handle bot deletion and recreation
        if (existingInterview.recallBotId && (meetLink || scheduledDateTime)) {
          const botOperations = async () => {
            try {
              // Delete old bot
              await deleteBot(existingInterview.recallBotId);
              console.log(`Deleted existing bot for reschedule: ${existingInterview.recallBotId}`);

              // Create new bot if supported platform
              const newMeetLink = meetLink || existingInterview.metadata?.meetLink;
              if (newMeetLink) {
                const supportedPlatforms = ['meet.google.com', 'zoom.us', 'teams.microsoft.com', 'teams.live.com'];
                const isSupported = supportedPlatforms.some(platform => newMeetLink.includes(platform));
                if (isSupported) {
                  let duration = existingInterview.metadata?.duration;
                  if (scheduledDateTime && endDateTime) {
                    duration = Math.round((new Date(endDateTime) - new Date(scheduledDateTime)) / (1000 * 60));
                  }

                  const newBot = await createInterviewBot(newMeetLink, {
                    levelAttemptId: parseInt(attemptId),
                    candidateName: existingInterview.metadata?.candidateName,
                    jobId: existingInterview.jobId,
                    jobTitle: existingInterview.jobTitle,
                    organizationId: existingInterview.organizationId,
                    timezone: organization?.timezone || existingInterview.timezone || 'UTC',
                    scheduledDateTime: scheduledDateTime || existingInterview.metadata?.scheduledDateTime,
                    duration: duration,
                    interviewType: interviewType
                  });
                  return {
                    oldBotId: existingInterview.recallBotId,
                    newBotId: newBot.id,
                    status: 'rescheduled',
                  };
                }
              }
            } catch (botError) {
              console.error("Error managing bot for reschedule:", botError);
              return {
                error: "Failed to update bot",
                details: botError.message,
              };
            }
            return null;
          };

          updates.push(botOperations());
        }

        // Execute level attempt update and bot operations in parallel
        const [, botResult] = await Promise.all(updates);
        botUpdateResult = botResult || null;

        // Update interview record
        const updatedInterview = await fastify.prisma.candidateInterview.update({
          where: { id: parseInt(candidateInterviewId) },
          data: {
            metadata: updatedInterviewMetadata,
            participantEmails: finalParticipantEmails,
            status: 'RESCHEDULED',
            timezone: organization?.timezone || existingInterview.timezone || 'UTC',
            recallBotId: botUpdateResult?.newBotId || existingInterview.recallBotId,
            recallBotStatus: botUpdateResult?.newBotId ? 'active' : existingInterview.recallBotStatus,
            recallBotScheduledAt: botUpdateResult?.newBotId ? new Date() : existingInterview.recallBotScheduledAt,
            updatedAt: new Date(),
          }
        });

        // Send reschedule notification emails asynchronously (don't wait)
        setImmediate(async () => {
          try {
            const candidateEmail = candidate?.email || existingInterview.metadata?.candidateEmail || existingInterview.candidateEmail;
            const emailDuration = endDateTime && scheduledDateTime
              ? Math.round((new Date(endDateTime) - new Date(scheduledDateTime)) / (1000 * 60))
              : existingInterview.metadata?.duration;

            const platform = interviewType === 'google' ? 'Google Meet' : interviewType === 'microsoft' || interviewType === 'azure' ? 'Microsoft Teams' : 'Manual';

            const emailPromises = [];

            if (candidateEmail) {
              emailPromises.push(
                sendRescheduleCandidateEmail(candidateEmail, {
                  candidateName: existingInterview.metadata?.candidateName || existingInterview.candidateName,
                  title: updatedInterviewMetadata.title,
                  previousDateTime: existingInterview.metadata?.scheduledDateTime,
                  newScheduledDateTime: scheduledDateTime || existingInterview.metadata?.scheduledDateTime,
                  duration: emailDuration,
                  meetLink: meetLink || existingInterview.metadata?.meetLink,
                  reason,
                  organization: organization?.name || 'HireFlow',
                  organizationId: request.user.organizationId,
                  platform
                })
              );
            }

            const participantsToNotify = finalParticipantEmails.filter(email => email && email !== candidateEmail);
            participantsToNotify.forEach(email => {
              emailPromises.push(
                sendRescheduleParticipantEmail(email, {
                  candidateName: existingInterview.metadata?.candidateName || existingInterview.candidateName,
                  title: updatedInterviewMetadata.title,
                  previousDateTime: existingInterview.metadata?.scheduledDateTime,
                  newScheduledDateTime: scheduledDateTime || existingInterview.metadata?.scheduledDateTime,
                  duration: emailDuration,
                  meetLink: meetLink || existingInterview.metadata?.meetLink,
                  reason,
                  organization: organization?.name || 'HireFlow',
                  organizationId: request.user.organizationId,
                  platform
                })
              );
            });

            await Promise.all(emailPromises);
            console.log(`Reschedule emails sent to candidate and ${participantsToNotify.length} participants`);
          } catch (emailError) {
            console.error("Error sending reschedule emails:", emailError);
          }
        });

        // Return response immediately
        reply.send({
          success: true,
          data: {
            interview: {
              ...updatedInterview,
              job,
              candidate
            },
            botUpdate: botUpdateResult,
            attemptId: parseInt(attemptId),
          },
          message: "Interview rescheduled successfully",
        });
      } catch (error) {
        console.error("Error rescheduling interview:", error);
        reply.status(500).send({
          success: false,
          error: "Failed to reschedule interview",
          details: error.message,
        });
      }
    }
  );

  // GET INTERVIEW TRANSCRIPT BY ATTEMPT ID
  fastify.get(
    "/attempt/:attemptId/transcript",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const { attemptId } = request.params;

        const levelAttempt = await fastify.prisma.levelAttempt.findFirst({
          where: {
            id: parseInt(attemptId),
            stageProgress: {
                candidateProgress: {
                  jobUser: {
                    job: {
                      organizationId: request.user.organizationId,
                    },
                  },
                },
              },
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
                            jobId: true,
                            firstName: true,
                            lastName: true,
                            email: true,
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

        if (!levelAttempt) {
          return reply.status(404).send({
            success: false,
            error: "Interview attempt not found or access denied",
          });
        }

        const candidate =
          levelAttempt.stageProgress.candidateProgress.jobUser;

        // Data-scope check: RBAC scope first, legacy role fallback
        const transcriptScope = fastify.getDataScope ? await fastify.getDataScope(request, 'jobs') : null;
        const hasFullAccess = transcriptScope === 'all' || request.userRoles.isMaintainer || request.userRoles.isCreator;

        if (!hasFullAccess) {
          if (candidate.job.createdBy !== request.user.id) {
            return reply.status(403).send({
              success: false,
              error: "You can only access transcripts for jobs you created",
            });
          }
        }

        let transcriptData =
          levelAttempt.rawData?.transcriptContent ||
          levelAttempt.rawData?.body?.data?.transcript ||
          levelAttempt.rawData?.data?.transcript ||
          null;

        // Older attempts only have the Recall transcript's metadata ({id, ...}); fetch
        // the content from Recall and save it.
        if (transcriptData && !Array.isArray(transcriptData) && typeof transcriptData === "object" && transcriptData.id) {
          try {
            const meta = await fetchTranscriptMetadata({ data: { transcript: { id: transcriptData.id } } });
            transcriptData = await downloadTranscriptData(meta);
            // Backfill for attempts processed before transcripts were persisted
            await fastify.prisma.levelAttempt.update({
              where: { id: levelAttempt.id },
              data: { rawData: { ...levelAttempt.rawData, transcriptContent: transcriptData } },
            });
          } catch (fetchError) {
            logger.error("Failed to fetch interview transcript from Recall:", fetchError);
            transcriptData = null;
          }
        }

        // Map transcript fields to frontend expected format
        let transcript = null;
        if (transcriptData) {
          if (typeof transcriptData === "string") {
            try {
              transcriptData = JSON.parse(transcriptData);
            } catch (parseError) {
              logger.error("Failed to parse interview transcript:", parseError);
              transcript = transcriptData;
            }
          }

          if (Array.isArray(transcriptData)) {
            transcript = transcriptData.map((item) => {
              const speaker =
                item.speaker || item.role || item.name || item.participant?.name || "Unknown";
              // Recall format: { participant, words: [{ text, start_timestamp: { relative } }] }
              const message = item.message || item.text || item.content ||
                (item.words || []).map((w) => w.text).join(" ").trim();
              const secs = item.time_in_call_secs ?? (item.words?.[0]?.start_timestamp?.relative != null
                ? Math.floor(item.words[0].start_timestamp.relative)
                : null);
              const timestamp = secs != null
                ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`
                : item.timestamp || null;

              return { speaker, message, timestamp };
            }).filter((m) => m.message);
          } else if (typeof transcriptData === "object") {
            transcript = [
              {
                speaker:
                  transcriptData.speaker || transcriptData.role || "Unknown",
                message:
                  transcriptData.message ||
                  transcriptData.text ||
                  transcriptData.content ||
                  "",
                timestamp: transcriptData.timestamp || null,
              },
            ];
          } else {
            transcript = transcriptData;
          }
        }

        return reply.send({
          success: true,
          data: {
            id: levelAttempt.id,
            candidateId: candidate.id,
            candidateName:
              `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim(),
            candidateEmail: candidate.email,
            jobId: candidate.jobId,
            jobTitle: candidate.job?.title,
            status: levelAttempt.status,
            scheduledAt: levelAttempt.scheduledAt,
            startedAt: levelAttempt.startedAt,
            completedAt: levelAttempt.completedAt,
            duration: levelAttempt.duration,
            transcript,
          },
          message: "Transcript retrieved successfully",
        });
      } catch (error) {
        logger.error("Error fetching interview transcript:", error);
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch interview transcript",
          details: error.message,
        });
      }
    },
  );

  // GET INTERVIEW RECORDING BY ATTEMPT ID
  fastify.get(
    "/attempt/:attemptId/recording",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const { attemptId } = request.params;

        // Find the CandidateInterview by attemptId to get recallBotId
        const candidateInterview = await fastify.prisma.candidateInterview.findFirst({
          where: {
            attemptId: parseInt(attemptId),
            organizationId: request.user.organizationId,
          },
          select: {
            id: true,
            recallBotId: true,
            recallBotStatus: true,
            candidateName: true,
            jobTitle: true,
            scheduledDateTime: true,
            metadata: true,
          },
        });

        if (!candidateInterview) {
          return reply.status(404).send({
            success: false,
            error: "Interview not found or access denied",
          });
        }

        if (!candidateInterview.recallBotId) {
          return reply.send({
            success: true,
            data: {
              available: false,
              reason: "no_bot",
              message: "No recording bot was configured for this interview.",
            },
          });
        }

        // Fetch bot details from Recall.ai to get recording URLs
        const { getBotStatus } = await import('../../services/interview/recallBotService.js');

        let botData;
        try {
          botData = await getBotStatus(candidateInterview.recallBotId);
        } catch (botError) {
          console.error("Error fetching bot status from Recall.ai:", botError.message);
          return reply.send({
            success: true,
            data: {
              available: false,
              reason: "api_error",
              message: "Unable to retrieve recording information. The recording may no longer be available.",
            },
          });
        }

        // Extract recording info from bot data
        const recordings = botData.recordings || [];
        const latestRecording = recordings.length > 0 ? recordings[0] : null;

        if (!latestRecording) {
          return reply.send({
            success: true,
            data: {
              available: false,
              reason: "no_recording",
              message: "No recording is available for this interview. The bot may not have recorded the session.",
            },
          });
        }

        // Check if recording has expired
        const expiresAt = latestRecording.expires_at;
        const isExpired = expiresAt && new Date(expiresAt) < new Date();

        if (isExpired) {
          return reply.send({
            success: true,
            data: {
              available: false,
              reason: "expired",
              message: "The recording has expired and is no longer available.",
              expiredAt: expiresAt,
            },
          });
        }

        // Get video URL from media_shortcuts or bot data
        const videoUrl = latestRecording.media_shortcuts?.video_mixed?.download_url
          || botData.video_url
          || null;

        if (!videoUrl) {
          // Recording exists but may still be processing
          const recordingStatus = latestRecording.status?.code || latestRecording.status || 'unknown';
          if (recordingStatus === 'processing' || recordingStatus === 'pending') {
            return reply.send({
              success: true,
              data: {
                available: false,
                reason: "processing",
                message: "The recording is still being processed. Please check back in a few minutes.",
              },
            });
          }

          return reply.send({
            success: true,
            data: {
              available: false,
              reason: "no_video_url",
              message: "Recording data exists but no video URL is available.",
            },
          });
        }

        return reply.send({
          success: true,
          data: {
            available: true,
            videoUrl,
            expiresAt,
            recordingId: latestRecording.id,
            startedAt: latestRecording.started_at,
            completedAt: latestRecording.completed_at,
          },
          message: "Recording retrieved successfully",
        });
      } catch (error) {
        console.error("Error fetching interview recording:", error);
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch interview recording",
          details: error.message,
        });
      }
    },
  );

  // CANCEL INTERVIEW BY ATTEMPT ID
  fastify.put(
    "/attempt/:attemptId/cancel",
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
        const { reason } = request.body;
        console.log("Cancel reason:", reason, attemptId);
        // Find the level attempt with its metadata
        const levelAttempt = await fastify.prisma.levelAttempt.findFirst({
          where: {
            id: parseInt(attemptId),
            stageProgress: {
                candidateProgress: {
                  jobUser: {
                    job: {
                      organizationId: request.user.organizationId,
                    }
                  }
                }
              }
          },
        });

        if (!levelAttempt) {
          return reply.status(404).send({
            success: false,
            error: "Interview attempt not found or access denied",
          });
        }

        // Extract interview details from metadata
        const metadata = levelAttempt.metaData;
        const interviewType = metadata?.interviewType || metadata?.platform;
        const candidateInterviewId = metadata?.candidateInterviewRecord?.candidateInterviewId;

        if (!candidateInterviewId) {
          return reply.status(400).send({
            success: false,
            error: "No interview record found in attempt metadata",
          });
        }

        // Verify the interview exists and belongs to the user's organization
        const existingInterview = await fastify.prisma.candidateInterview.findFirst({
          where: {
            id: parseInt(candidateInterviewId),
            organizationId: request.user.organizationId,
          },
        });

        if (!existingInterview) {
          return reply.status(404).send({
            success: false,
            error: "Interview not found or access denied",
          });
        }

        // Prevent double-cancel
        if (existingInterview.status === 'CANCELLED') {
          return reply.status(409).send({
            success: false,
            error: "Interview is already cancelled",
          });
        }

        // Import services
        const { deleteBot } = await import('../../services/interview/recallBotService.js');
        const { sendCancelCandidateEmail, sendCancelParticipantEmail } = await import('../../services/communication/emails/interview-emails.js');

        // Delete associated bot if it exists
        let botDeletionResult = null;
        if (existingInterview.recallBotId) {
          try {
            await deleteBot(existingInterview.recallBotId);
            botDeletionResult = {
              botId: existingInterview.recallBotId,
              status: 'deleted',
            };
          } catch (botError) {
            console.error("Error deleting bot:", botError);
            botDeletionResult = {
              botId: existingInterview.recallBotId,
              error: "Failed to delete bot",
              details: botError.message,
            };
          }
        }

        // Delete/release calendar event based on interview type
        let calendarResult = null;
        const googleEventId = existingInterview.metadata?.googleEventId || (interviewType === 'google' ? existingInterview.metadata?.calendarEventId : null);
        const azureEventId = existingInterview.metadata?.azureEventId || (interviewType === 'microsoft' ? existingInterview.metadata?.calendarEventId : null);
        const isFromBlock = existingInterview.metadata?.predefinedBlockBooked || existingInterview.metadata?.fromExistingBlock;

        if (interviewType === 'google' && googleEventId) {
          try {
            const { createGoogleCalendarClient } = await import('../../services/interview/googleInterview/calendarService.js');
            const googleAccount = await fastify.prisma.oauthAccount.findFirst({
              where: { userId: request.user.id, provider: 'google' },
            });

            if (googleAccount) {
              const calendar = createGoogleCalendarClient(fastify.prisma, googleAccount);

              if (isFromBlock) {
                // Release the slot — rename back to "Interview Block"
                try {
                  const existingEvent = await calendar.events.get({ calendarId: "primary", eventId: googleEventId });
                  await calendar.events.update({
                    calendarId: "primary",
                    eventId: googleEventId,
                    resource: {
                      ...existingEvent.data,
                      summary: "Interview Block",
                      attendees: [],
                      conferenceData: null,
                    },
                    sendUpdates: "all",
                  });
                  calendarResult = { status: 'slot_released', eventId: googleEventId };
                  console.log(`[CANCEL] Released Google slot: ${googleEventId}`);
                } catch (releaseError) {
                  console.error("[CANCEL] Error releasing Google slot, falling back to delete:", releaseError);
                  await calendar.events.delete({ calendarId: "primary", eventId: googleEventId, sendUpdates: "all" });
                  calendarResult = { status: 'deleted', eventId: googleEventId };
                }
              } else {
                await calendar.events.delete({ calendarId: "primary", eventId: googleEventId, sendUpdates: "all" });
                calendarResult = { status: 'deleted', eventId: googleEventId };
                console.log(`[CANCEL] Deleted Google calendar event: ${googleEventId}`);
              }
            }
          } catch (calendarError) {
            console.error("[CANCEL] Error managing Google calendar:", calendarError);
            calendarResult = { error: "Failed to update Google calendar", details: calendarError.message };
          }
        } else if ((interviewType === 'microsoft' || interviewType === 'azure') && azureEventId) {
          try {
            const { getFreshAzureAccessToken } = await import('../../services/interview/azureInterview/tokenService.js');
            const { updateAzureCalendarEvent } = await import('../../services/interview/azureInterview/calendarService.js');
            const accessToken = await getFreshAzureAccessToken(fastify.prisma, request.user.id);

            if (isFromBlock) {
              // Release the slot — rename back to "Interview Block"
              try {
                await updateAzureCalendarEvent(accessToken, azureEventId, 'Interview Block', 'Available interview slot', [], null, null, existingInterview.timezone || 'UTC');
                calendarResult = { status: 'slot_released', eventId: azureEventId };
                console.log(`[CANCEL] Released Azure slot: ${azureEventId}`);
              } catch (releaseError) {
                console.error("[CANCEL] Error releasing Azure slot, falling back to delete:", releaseError);
                const deleteResponse = await fetch(`https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(azureEventId)}`, {
                  method: 'DELETE',
                  headers: { 'Authorization': `Bearer ${accessToken}` },
                });
                calendarResult = { status: deleteResponse.ok ? 'deleted' : 'delete_failed', eventId: azureEventId };
              }
            } else {
              const deleteResponse = await fetch(`https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(azureEventId)}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${accessToken}` },
              });
              calendarResult = { status: (deleteResponse.ok || deleteResponse.status === 204) ? 'deleted' : 'delete_failed', eventId: azureEventId };
              console.log(`[CANCEL] Deleted Azure calendar event: ${azureEventId}`);
            }
          } catch (calendarError) {
            console.error("[CANCEL] Error managing Azure calendar:", calendarError);
            calendarResult = { error: "Failed to update Azure calendar", details: calendarError.message };
          }
        }

        // Update both records atomically in a single transaction to prevent partial cancellation
        const cancelTime = new Date();
        const cancelTimeISO = cancelTime.toISOString();

        const updatedAttemptMetadata = {
          ...metadata, // Preserve all existing metadata
          canceledAt: cancelTimeISO,
          canceledBy: request.user.id,
          cancelReason: reason,
          cancelDetails: {
            canceledAt: cancelTimeISO,
            canceledBy: request.user.id,
            reason: reason,
            interviewId: candidateInterviewId,
          }
        };

        await fastify.prisma.$transaction([
          fastify.prisma.levelAttempt.update({
            where: { id: parseInt(attemptId) },
            data: {
              status: 'CANCELED',
              metaData: updatedAttemptMetadata,
              completedAt: cancelTime,
            }
          }),
          fastify.prisma.candidateInterview.update({
            where: { id: parseInt(candidateInterviewId) },
            data: {
              status: 'CANCELLED',
              updatedAt: cancelTime,
              metadata: {
                ...existingInterview.metadata,
                canceledAt: cancelTimeISO,
                canceledBy: request.user.id,
                cancelReason: reason,
                slotReleased: calendarResult?.status === 'slot_released',
              },
            }
          })
        ]);

        // Send cancellation emails asynchronously
        setImmediate(async () => {
          try {
            const candidateEmail = existingInterview.metadata?.candidateEmail || existingInterview.candidateEmail;
            const platform = interviewType === 'google' ? 'Google Meet' : interviewType === 'microsoft' || interviewType === 'azure' ? 'Microsoft Teams' : 'Manual';

            const emailPromises = [];

            if (candidateEmail) {
              emailPromises.push(
                sendCancelCandidateEmail(candidateEmail, {
                  candidateName: existingInterview.metadata?.candidateName || existingInterview.candidateName,
                  title: existingInterview.metadata?.title || 'Interview',
                  scheduledDateTime: existingInterview.metadata?.scheduledDateTime,
                  reason,
                  platform,
                  timezone: existingInterview.timezone || existingInterview.metadata?.timezone || 'UTC',
                  organizationId: request.user.organizationId,
                })
              );
            }

            const participants = existingInterview.participantEmails || existingInterview.metadata?.participantEmails || [];
            const participantsToNotify = participants.filter(email => email && email !== candidateEmail);
            participantsToNotify.forEach(email => {
              emailPromises.push(
                sendCancelParticipantEmail(email, {
                  candidateName: existingInterview.metadata?.candidateName || existingInterview.candidateName,
                  title: existingInterview.metadata?.title || 'Interview',
                  scheduledDateTime: existingInterview.metadata?.scheduledDateTime,
                  reason,
                  platform,
                  timezone: existingInterview.timezone || existingInterview.metadata?.timezone || 'UTC',
                  organizationId: request.user.organizationId,
                })
              );
            });

            await Promise.all(emailPromises);
            console.log(`Cancel emails sent to candidate and ${participantsToNotify.length} participants`);
          } catch (emailError) {
            console.error("Error sending cancel emails:", emailError);
          }
        });

        reply.send({
          success: true,
          data: {
            interviewId: candidateInterviewId,
            attemptId: parseInt(attemptId),
            botDeletion: botDeletionResult,
            calendarUpdate: calendarResult,
          },
          message: "Interview canceled successfully",
        });
      } catch (error) {
        console.error("Error canceling interview:", error);
        reply.status(500).send({
          success: false,
          error: "Failed to cancel interview",
          details: error.message,
        });
      }
    }
  );

  // Capture raw body for Svix webhook signature verification (same pattern as billing/ElevenLabs)
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    request.rawBody = body;
    try {
      const json = JSON.parse(body);
      done(null, json);
    } catch (err) {
      done(err, undefined);
    }
  });

  fastify.post("/webhook/recall", {

  }, async (request, reply) => {
    try {
      const { body } = request;

      // Webhook secret verification — Recall.ai uses Svix-based signature headers
      // (svix-id, svix-timestamp, svix-signature) for workspace-level webhooks.
      // For per-bot realtime webhooks, we also support query-param token as a fallback.
      const webhookSecret = process.env.RECALL_WEBHOOK_SECRET;
      let recallSvixId = null;
      if (webhookSecret) {
        const crypto = await import('node:crypto');
        const svixId = request.headers['svix-id'];
        recallSvixId = svixId || null;
        const svixTimestamp = request.headers['svix-timestamp'];
        const svixSignature = request.headers['svix-signature'];
        const queryToken = request.query?.token;

        let isValid = false;

        if (svixId && svixTimestamp && svixSignature && request.rawBody) {
          // Svix signature verification (workspace-level webhook)
          // The secret may have a 'whsec_' prefix — strip it before base64-decoding
          let secretKey = webhookSecret;
          if (secretKey.startsWith('whsec_')) {
            secretKey = secretKey.slice(6);
          }
          const secretBytes = Buffer.from(secretKey, 'base64');

          // Construct signed content: "{svix-id}.{svix-timestamp}.{rawBody}"
          const signedContent = `${svixId}.${svixTimestamp}.${request.rawBody}`;
          const expectedSignature = crypto
            .createHmac('sha256', secretBytes)
            .update(signedContent)
            .digest('base64');

          // svix-signature may contain multiple signatures separated by spaces (e.g. "v1,abc v1,def")
          const signatures = svixSignature.split(' ');
          isValid = signatures.some(sig => {
            const parts = sig.split(',');
            // Format: "v1,<base64-signature>"
            return parts.length === 2 && parts[1] === expectedSignature;
          });

          if (!isValid) {
            console.warn('[INTERVIEW WEBHOOK] ⚠️ Svix signature mismatch — rejecting request');
          }
        } else if (queryToken) {
          // Query param token verification (per-bot realtime webhook)
          const bufExpected = Buffer.from(webhookSecret, 'utf8');
          const bufProvided = Buffer.from(queryToken, 'utf8');
          isValid = bufExpected.length === bufProvided.length &&
            crypto.timingSafeEqual(bufExpected, bufProvided);

          if (!isValid) {
            console.warn('[INTERVIEW WEBHOOK] ⚠️ Query token mismatch — rejecting request');
          }
        }

        if (!isValid) {
          console.warn('[INTERVIEW WEBHOOK] ⚠️ Webhook authentication failed — rejecting request');
          return reply.code(401).send({
            success: false,
            error: 'Unauthorized: invalid webhook secret'
          });
        }
      }

      const { statusCode, body: responseBody } = await processRecallWebhookEvent(fastify.prisma, body, recallSvixId);
      return reply.code(statusCode).send(responseBody);
    } catch (error) {
      console.error("Critical webhook processing error:", error);

      return reply.code(500).send({
        success: false,
        error: "Internal server error",
        details: error.message
      });
    }
  });
}
