import { sendRescheduleCandidateEmail, sendRescheduleParticipantEmail } from "../../../services/communication/emails/interview-emails.js";
import  {createInterviewBot,  deleteBot } from "../../../services/interview/recallBotService.js"
import { updateLevelAttemptStatus } from "../../../services/utils/attemptService.js";

export default async function manualManagementRoutes(fastify) {

  // RESCHEDULE MANUAL INTERVIEW
  fastify.put(
    "/manual-interviews/:id/reschedule",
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
        const { scheduledDateTime, endDateTime, meetLink, participantEmails, reason } = request.body;
        console.log("Reschedule request body:", request.body);

        // Find the interview to ensure it exists and belongs to the user
        const existingInterview = await fastify.prisma.candidateInterview.findFirst({
          where: {
            id: parseInt(id),
            createdBy: request.user.id,
            organizationId: request.user.organizationId,
            interviewType: 'manual',
          }
        });

        if (!existingInterview) {
          return reply.status(404).send({
            success: false,
            error: "Interview not found or access denied",
          });
        }

        // Get organization timezone
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: request.user.organizationId },
          select: { timezone: true, name: true }
        });

        // Get related data separately
        const job = await fastify.prisma.jobs.findFirst({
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
        const newMeetLink = meetLink || existingInterview.metadata?.meetLink;
        if (newMeetLink) {
          try {
            const supportedPlatforms = ['meet.google.com', 'zoom.us', 'teams.microsoft.com', 'teams.live.com'];
            const isSupported = supportedPlatforms.some(platform => newMeetLink.includes(platform));
            
            if (isSupported) {
              // Calculate duration if endDateTime is provided
              let duration = existingInterview.metadata?.duration;
              if (scheduledDateTime && endDateTime) {
                duration = Math.round((new Date(endDateTime) - new Date(scheduledDateTime)) / (1000 * 60));
              }
              
              const newBot = await createInterviewBot(newMeetLink, {
                levelAttemptId: existingInterview.attemptId,
                interviewId: existingInterview.id,
                candidateName: existingInterview.metadata?.candidateName,
                jobId: existingInterview.jobId,
                jobTitle: existingInterview.jobTitle,
                organizationId: existingInterview.organizationId,
                timezone: organization?.timezone || existingInterview.timezone || 'UTC',
                scheduledDateTime: scheduledDateTime || existingInterview.metadata?.scheduledDateTime,
                duration: duration,
                interviewType: 'manual'
              });
              
              botUpdateResult = {
                oldBotId: oldBotId,
                newBotId: newBot.id,
                status: oldBotId ? 'rescheduled' : 'created',
              };
              console.log(`Bot ${oldBotId ? 'rescheduled' : 'created'} for interview ${existingInterview.id}: ${newBot.id}`);
            } else {
              console.warn(`Meeting link platform not supported for bot: ${newMeetLink}`);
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
              rescheduledAt: new Date().toISOString(),
              rescheduledBy: request.user.id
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
              meetLink: meetLink || existingInterview.metadata?.meetLink,
              reason,
              organization: organization?.name || 'HireFlow',
              organizationId: request.user.organizationId,
              timezone: organization?.timezone || existingInterview.timezone || 'UTC',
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
              meetLink: meetLink || existingInterview.metadata?.meetLink,
              reason,
              organization: organization?.name || 'HireFlow',
              organizationId: request.user.organizationId,
              timezone: organization?.timezone || existingInterview.timezone || 'UTC',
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
          },
          message: "Interview rescheduled successfully",
        });
      } catch (error) {
        console.error("Error rescheduling manual interview:", error);
        reply.status(500).send({
          success: false,
          error: "Failed to reschedule interview",
          details: error.message,
        });
      }
    }
  );



  // DELETE MANUAL INTERVIEW
  fastify.put(
    "/manual-interviews/:id/cancel",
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
            interviewType: 'manual',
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
        await updateLevelAttemptStatus(fastify.prisma, existingInterview.attemptId, 'CANCELED', { reason });
        
        // Update interview status to CANCELLED
        await fastify.prisma.candidateInterview.update({
          where: { id: parseInt(id) },
          data: {
            status: 'CANCELLED',
            updatedAt: new Date(),
          }
        });

        reply.send({
          success: true,
          data: {
            interviewId: id,
            botDeletion: botDeletionResult,
          },
          message: "Interview canceled successfully",
        });

      } catch (error) {
        console.error("Error deleting manual interview:", error);
        reply.status(500).send({
          success: false,
          error: "Failed to delete interview",
          details: error.message,
        });
      }
    }
  );

}
