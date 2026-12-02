import { updateLevelAttemptStatus } from "../../../services/utils/attemptService.js";
import { createInterviewBot, deleteBot, getBotStatus } from "../../../services/interview/recallBotService.js";
import { sendRescheduleCandidateEmail, sendRescheduleParticipantEmail, sendCancelCandidateEmail, sendCancelParticipantEmail } from "../../../services/communication/emails/interview-emails.js";
import { createGoogleCalendarClient } from "../../../services/interview/googleInterview/calendarService.js";

export default async function googleManagementRoutes(fastify) {

  // RESCHEDULE GOOGLE INTERVIEW
  fastify.put(
    "/google-interviews/:id/reschedule",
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
        const { scheduledDateTime, endDateTime, participantEmails, reason } = request.body;

        // Find the interview to ensure it exists and belongs to the user
        const existingInterview = await fastify.prisma.candidateInterview.findFirst({
          where: {
            id: parseInt(id),
            createdBy: request.user.id,
            organizationId: request.user.organizationId,
            interviewType: 'google',
          }
        });

        if (!existingInterview) {
          return reply.status(404).send({
            success: false,
            error: "Interview not found or access denied",
          });
        }

        // Get organization timezone and name
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: request.user.organizationId },
          select: { timezone: true, name: true }
        });

        // Get related data separately
        const job = await fastify.prisma.jobs.findUnique({
          where: { 
            id: existingInterview.jobId,
            deletedAt: null,
          },
          select: { id: true, title: true }
        });

        const candidate = await fastify.prisma.jobUser.findFirst({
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
        });

        // Handle participants list - keep existing if new list is empty, merge if new list provided
        let finalParticipantEmails = existingInterview.participantEmails || [];
        if (participantEmails && participantEmails.length > 0) {
          // Merge with existing participants, avoiding duplicates
          const existingEmails = new Set(finalParticipantEmails);
          participantEmails.forEach(email => {
            if (email && !existingEmails.has(email)) {
              finalParticipantEmails.push(email);
            }
          });
        }

        // Update Google Calendar event if requested and user has Google OAuth
        let calendarUpdateResult = null;
          try {
            // Get user's Google OAuth account
            const googleAccount = await fastify.prisma.oauthAccount.findFirst({
              where: {
                userId: request.user.id,
                provider: 'google',
              },
            });

            if (googleAccount) {
              // Use shared calendar client with auto-refresh token handler
              const calendar = createGoogleCalendarClient(fastify.prisma, googleAccount);

              // Get existing event
              const existingEvent = await calendar.events.get({
                calendarId: "primary",
                eventId: existingInterview.metadata?.googleEventId,
              });

              // Calculate end time if endDateTime is provided, otherwise use duration logic
              let endTime = existingEvent.data.end.dateTime;
              if (endDateTime) {
                endTime = endDateTime;
              } else if (scheduledDateTime) {
                // If only scheduledDateTime is provided, keep the same duration
                const originalDuration = new Date(existingEvent.data.end.dateTime) - new Date(existingEvent.data.start.dateTime);
                endTime = new Date(new Date(scheduledDateTime).getTime() + originalDuration).toISOString();
              }

              // Handle participant updates
              let updatedAttendees = existingEvent.data.attendees || [];
              if (finalParticipantEmails && finalParticipantEmails.length > 0) {
                // Get candidate email from existing interview
                const candidateEmail = existingInterview.candidateEmail || existingInterview.metadata?.candidateEmail;
                
                // Build new participants list (candidate + new participants)
                let allParticipants = [candidateEmail, ...finalParticipantEmails.filter(e => e && e !== candidateEmail)];
                allParticipants = [...new Set(allParticipants)]; // Remove duplicates
                
                updatedAttendees = allParticipants.map(email => ({ email, responseStatus: "needsAction" }));
              }

              // Update the calendar event
              await calendar.events.update({
                calendarId: "primary",
                eventId: existingInterview.metadata.googleEventId,
                resource: {
                  ...existingEvent.data,
                  start: {
                    dateTime: scheduledDateTime || existingEvent.data.start.dateTime,
                    timeZone: existingEvent.data.start.timeZone,
                  },
                  end: {
                    dateTime: endTime,
                    timeZone: existingEvent.data.end.timeZone,
                  },
                  attendees: updatedAttendees,
                },
                sendUpdates: "all",
              });

              calendarUpdateResult = {
                status: 'updated',
                eventId: existingInterview.metadata.googleEventId,
              };
            }
          } catch (calendarError) {
            console.error("Error updating Google calendar event:", calendarError);
            calendarUpdateResult = {
              error: "Failed to update Google calendar",
              details: calendarError.message,
            };
          }
        

        // Handle bot management if meetLink is being updated or interview is rescheduled
        let botUpdateResult = null;
        const oldBotId = existingInterview.recallBotId;
        
        // Delete existing bot if it exists
        if (oldBotId) {
          try {
            await deleteBot(oldBotId);
            console.log(`Deleted existing bot for reschedule: ${oldBotId}`);
          } catch (botError) {
            console.error("Error deleting bot for reschedule:", botError);
          }
        }

        // Update level attempt status to RESCHEDULED (don't create new attempt)
        try {
          await updateLevelAttemptStatus(fastify.prisma, 
            existingInterview.attemptId,
            'RESCHEDULED',
            {
              candidateId: existingInterview.candidateId,
              jobId: existingInterview.jobId,
              organizationId: existingInterview.organizationId,
              attemptType: 'INTERVIEW',
              status: 'RESCHEDULED',
              interviewId: existingInterview.id,
              rescheduleReason: reason
            });
        } catch (err) {
          console.error('Error updating level attempt status:', err);
        }

        // Always create new bot if meeting link exists (regardless of whether bot existed before)
        const existingMeetLink = existingInterview.metadata?.meetLink;
        if (existingMeetLink) {
          try {
            const supportedPlatforms = ['meet.google.com', 'zoom.us', 'teams.microsoft.com', 'teams.live.com'];
            const isSupported = supportedPlatforms.some(platform => existingMeetLink.includes(platform));
            
            if (isSupported) {
              // Calculate duration if endDateTime is provided
              let duration = existingInterview.metadata?.duration;
              if (scheduledDateTime && endDateTime) {
                duration = Math.round((new Date(endDateTime) - new Date(scheduledDateTime)) / (1000 * 60));
              }
              
              const newBot = await createInterviewBot(existingMeetLink, {
                levelAttemptId: existingInterview.attemptId,
                interviewId: existingInterview.id,
                candidateName: existingInterview.metadata?.candidateName,
                jobId: existingInterview.jobId,
                jobTitle: existingInterview.jobTitle,
                organizationId: existingInterview.organizationId,
                timezone: organization?.timezone || existingInterview.timezone || 'UTC',
                scheduledDateTime: scheduledDateTime || existingInterview.metadata?.scheduledDateTime,
                duration: duration,
                interviewType: 'google'
              });
              
              botUpdateResult = {
                oldBotId: oldBotId,
                newBotId: newBot.id,
                status: oldBotId ? 'rescheduled' : 'created',
              };
              console.log(`Bot ${oldBotId ? 'rescheduled' : 'created'} for interview ${existingInterview.id}: ${newBot.id}`);
            } else {
              console.warn(`Meeting link platform not supported for bot: ${existingMeetLink}`);
              botUpdateResult = {
                error: "Platform not supported",
                details: "Meeting link platform is not supported for bot recording",
              };
            }
          } catch (botError) {
            console.error("Error creating new bot for reschedule:", botError);
            botUpdateResult = {
              error: "Failed to create bot",
              details: botError.message,
            };
          }
        } else {
          console.warn(`No meeting link found for interview ${existingInterview.id}, skipping bot creation`);
        }

        // Update interview metadata
        const updatedMetadata = {
          ...existingInterview.metadata,
          ...(scheduledDateTime && { scheduledDateTime }),
          ...(endDateTime && { 
            endDateTime,
            duration: Math.round((new Date(endDateTime) - new Date(scheduledDateTime || existingInterview.metadata?.scheduledDateTime)) / (1000 * 60))
          }),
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
              previousParticipants: existingInterview.metadata?.participantEmails || existingInterview.participantEmails,
              newParticipants: finalParticipantEmails,
              reason,
              rescheduledAt: new Date().toISOString(),
              rescheduledBy: request.user.id,
              calendarUpdated: calendarUpdateResult?.status === 'updated'
            }
          ]
        };

        // Update the interview
        const updatedInterview = await fastify.prisma.candidateInterview.update({
          where: { id: parseInt(id) },
          data: {
            metadata: updatedMetadata,
            participantEmails: finalParticipantEmails,
            status: 'RESCHEDULED',
            timezone: organization?.timezone || existingInterview.timezone || 'UTC',
            recallBotId: botUpdateResult?.newBotId || existingInterview.recallBotId,
            recallBotStatus: botUpdateResult?.newBotId ? 'active' : existingInterview.recallBotStatus,
            recallBotScheduledAt: botUpdateResult?.newBotId ? new Date() : existingInterview.recallBotScheduledAt,
            updatedAt: new Date(),
          }
        });

        // Remove the level attempt creation since we're only updating status

        // Add related data back to response
        const interviewWithDetails = {
          ...updatedInterview,
          job,
          candidate
        };

        // Send reschedule notification emails
        try {
          const candidateEmail = candidate?.email || existingInterview.metadata?.candidateEmail || existingInterview.candidateEmail;
          
          // Calculate duration for email
          const emailDuration = endDateTime && scheduledDateTime 
            ? Math.round((new Date(endDateTime) - new Date(scheduledDateTime)) / (1000 * 60))
            : existingInterview.metadata?.duration;

          // Send reschedule email to candidate
          if (candidateEmail) {
            await sendRescheduleCandidateEmail(candidateEmail, {
              candidateName: existingInterview.metadata?.candidateName || existingInterview.candidateName,
              title: updatedMetadata.title,
              previousDateTime: existingInterview.metadata?.scheduledDateTime,
              newScheduledDateTime: scheduledDateTime || existingInterview.metadata?.scheduledDateTime,
              duration: emailDuration,
              meetLink: existingInterview.metadata?.meetLink,
              reason,
              organization: organization?.name || 'HireFlow',
              organizationId: request.user.organizationId,
              timezone: organization?.timezone || existingInterview.timezone || 'UTC',
              platform: 'Google Meet'
            });
          }

          // Send reschedule emails to participants (exclude candidate email)
          const participantsToNotify = finalParticipantEmails.filter(email => email && email !== candidateEmail);
          for (const email of participantsToNotify) {
            await sendRescheduleParticipantEmail(email, {
              candidateName: existingInterview.metadata?.candidateName || existingInterview.candidateName,
              title: updatedMetadata.title,
              previousDateTime: existingInterview.metadata?.scheduledDateTime,
              newScheduledDateTime: scheduledDateTime || existingInterview.metadata?.scheduledDateTime,
              duration: emailDuration,
              meetLink: existingInterview.metadata?.meetLink,
              reason,
              organization: organization?.name || 'HireFlow',
              organizationId: request.user.organizationId,
              candidateEmail: candidateEmail,
              timezone: organization?.timezone || existingInterview.timezone || 'UTC',
              platform: 'Google Meet'
            });
          }

          console.log(`Reschedule emails sent to candidate and ${participantsToNotify.length} participants`);
        } catch (emailError) {
          console.error("Error sending reschedule emails:", emailError);
        }

        reply.send({
          success: true,
          data: {
            interview: interviewWithDetails,
            botUpdate: botUpdateResult,
            calendarUpdate: calendarUpdateResult,
          },
          message: "Google interview rescheduled successfully",
        });
      } catch (error) {
        console.error("Error rescheduling Google interview:", error);
        reply.status(500).send({
          success: false,
          error: "Failed to reschedule interview",
          details: error.message,
        });
      }
    }
  );

  // DELETE GOOGLE INTERVIEW
  fastify.put(
    "/google-interviews/:id/cancel",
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
        const {reason} = request.body;
        // First, find the interview to check if it has a bot
        const existingInterview = await fastify.prisma.candidateInterview.findFirst({
          where: {
            id: parseInt(id),
            createdBy: request.user.id,
            organizationId: request.user.organizationId,
            interviewType: 'google',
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

        // Delete/release Google Calendar event
        let calendarResult = null;
        const googleEventId = existingInterview.metadata?.googleEventId || existingInterview.metadata?.calendarEventId;
        if (googleEventId) {
          try {
            const googleAccount = await fastify.prisma.oauthAccount.findFirst({
              where: { userId: request.user.id, provider: 'google' },
            });

            if (googleAccount) {
              const calendar = createGoogleCalendarClient(fastify.prisma, googleAccount);

              // If interview was booked from a predefined block, release the slot
              if (existingInterview.metadata?.predefinedBlockBooked || existingInterview.metadata?.fromExistingBlock) {
                try {
                  const existingEvent = await calendar.events.get({
                    calendarId: "primary",
                    eventId: googleEventId,
                  });
                  // Rename back to "Interview Block" to make the slot available again
                  await calendar.events.update({
                    calendarId: "primary",
                    eventId: googleEventId,
                    resource: {
                      ...existingEvent.data,
                      summary: "Interview Block",
                      attendees: [], // Remove all attendees
                      conferenceData: null, // Remove meet link
                    },
                    sendUpdates: "all",
                  });
                  calendarResult = { status: 'slot_released', eventId: googleEventId };
                  console.log(`[GOOGLE CANCEL] Released slot back to available: ${googleEventId}`);
                } catch (releaseError) {
                  console.error("[GOOGLE CANCEL] Error releasing slot, falling back to delete:", releaseError);
                  // Fallback: delete the event if we can't rename it
                  await calendar.events.delete({ calendarId: "primary", eventId: googleEventId, sendUpdates: "all" });
                  calendarResult = { status: 'deleted', eventId: googleEventId };
                }
              } else {
                // Not from a block — just delete the calendar event
                await calendar.events.delete({
                  calendarId: "primary",
                  eventId: googleEventId,
                  sendUpdates: "all",
                });
                calendarResult = { status: 'deleted', eventId: googleEventId };
                console.log(`[GOOGLE CANCEL] Deleted calendar event: ${googleEventId}`);
              }
            }
          } catch (calendarError) {
            console.error("[GOOGLE CANCEL] Error managing calendar event:", calendarError);
            calendarResult = { error: "Failed to update calendar", details: calendarError.message };
          }
        }

        await updateLevelAttemptStatus(fastify.prisma, existingInterview.attemptId, 'CANCELED', { reason });

        // Update interview status to CANCELLED
        await fastify.prisma.candidateInterview.update({
          where: { id: parseInt(id) },
          data: {
            status: 'CANCELLED',
            updatedAt: new Date(),
            metadata: {
              ...existingInterview.metadata,
              canceledAt: new Date().toISOString(),
              canceledBy: request.user.id,
              cancelReason: reason,
              slotReleased: calendarResult?.status === 'slot_released',
            },
          }
        });

        // Send cancellation emails asynchronously
        setImmediate(async () => {
          try {
            const candidateEmail = existingInterview.metadata?.candidateEmail || existingInterview.candidateEmail;
            const timezone = existingInterview.timezone || existingInterview.metadata?.timezone || 'UTC';

            if (candidateEmail) {
              await sendCancelCandidateEmail(candidateEmail, {
                candidateName: existingInterview.metadata?.candidateName || existingInterview.candidateName,
                title: existingInterview.metadata?.title || 'Interview',
                scheduledDateTime: existingInterview.metadata?.scheduledDateTime,
                reason,
                platform: 'Google Meet',
                timezone,
                organizationId: existingInterview.organizationId,
              });
            }

            const participants = existingInterview.participantEmails || existingInterview.metadata?.participantEmails || [];
            const participantsToNotify = participants.filter(email => email && email !== candidateEmail);
            for (const email of participantsToNotify) {
              await sendCancelParticipantEmail(email, {
                candidateName: existingInterview.metadata?.candidateName || existingInterview.candidateName,
                title: existingInterview.metadata?.title || 'Interview',
                scheduledDateTime: existingInterview.metadata?.scheduledDateTime,
                reason,
                platform: 'Google Meet',
                timezone,
                organizationId: existingInterview.organizationId,
              });
            }
            console.log(`[GOOGLE CANCEL] Emails sent to candidate and ${participantsToNotify.length} participants`);
          } catch (emailError) {
            console.error('[GOOGLE CANCEL] Error sending cancel emails:', emailError);
          }
        });

        reply.send({
          success: true,
          data: {
            interviewId: id,
            botDeletion: botDeletionResult,
            calendarUpdate: calendarResult,
          },
          message: "Google interview canceled successfully",
        });
      } catch (error) {
        console.error("Error deleting Google interview:", error);
        reply.status(500).send({
          success: false,
          error: "Failed to delete interview",
          details: error.message,
        });
      }
    }
  );

}
