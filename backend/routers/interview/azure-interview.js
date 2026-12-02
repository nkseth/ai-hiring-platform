import microsoftManagementRoutes from "./management/microsoft-management.js";

// Import modular services
import {
  fetchAndValidateInterviewData,
  buildParticipantList,
  buildInterviewTitle,
  buildInterviewDataObject
} from '../../services/interview/azureInterview/validation.js';

import {
  createInterviewWithTransaction,
  updateRecordsWithBotDetails
} from '../../services/interview/azureInterview/database.js';

import {
  isAuthError,
  refreshAzureAccessToken,
  getFreshAzureAccessToken,
  getAzureAccount
} from '../../services/interview/azureInterview/tokenService.js';

import {
  updateAzureCalendarEvent,
  updateAzureCalendarEventName,
  getAzureCalendarEvents,
  createMeetingWithRetry
} from '../../services/interview/azureInterview/calendarService.js';

import {
  shouldCreateBot,
  createBotAsync
} from '../../services/interview/common/botService.js';

import {
  sendEmailsAsync
} from '../../services/interview/common/emailService.js';

export default async function azureInterviewRoutes(fastify) {

  // CREATE MICROSOFT TEAMS INTERVIEW
  fastify.post(
    "/create/microsoft",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        console.log('[AZURE INTERVIEW] Starting interview creation');

        // Step 1: Get Azure account and access token
        const azureAccount = await getAzureAccount(fastify.prisma, request.user.id);

        let accessToken;
        try {
          accessToken = await getFreshAzureAccessToken(fastify.prisma, request.user.id);
        } catch (error) {
          console.error('[AZURE INTERVIEW] Error getting token:', error);
          return reply.status(401).send({
            success: false,
            error: "Failed to get valid Azure token. Please reconnect.",
            needsReconnection: true,
            provider: 'azure'
          });
        }

        // Step 2: Extract request parameters
        const {
          candidateId,
          jobId,
          description,
          startTime,
          endTime,
          interviewType = "technical",
          interviewBlockId = null,
          participantEmails = [],
          eventId = null
        } = request.body;

        console.log('[AZURE INTERVIEW] Parameters extracted for candidate:', candidateId);

        // Step 3: Fetch and validate data
        const validatedData = await fetchAndValidateInterviewData(fastify.prisma, {
          candidateId,
          jobId,
          organizationId: request.user.organizationId
        });

        const { candidate, jobTitle, organizationTimezone, organizationName } = validatedData;
        const candidateName = `${candidate.firstName} ${candidate.lastName}`;
        const finalCandidateEmail = candidate.email;

        // Step 4: Build participants and title
        const allParticipants = buildParticipantList(finalCandidateEmail, participantEmails);
        const improvedTitle = buildInterviewTitle(jobTitle, candidateName);

        console.log('[AZURE INTERVIEW] Data validated, participants:', allParticipants.length);

        // Step 5: Handle event creation/update
        let teamsMeeting = null;
        let calendarEvent = null;
        let meetLink = null;
        let isUpdatingExistingBlock = false;

        if (eventId) {
          // Update existing predefined block
          isUpdatingExistingBlock = true;

          try {
            const updatedEvent = await updateAzureCalendarEvent(
              accessToken,
              eventId,
              `Interview Scheduled - ${candidateName}`,
              description || `Interview with ${candidateName}`,
              allParticipants,
              startTime,
              endTime,
              organizationTimezone
            );

            calendarEvent = {
              id: updatedEvent.id,
              webLink: updatedEvent.webLink,
              subject: updatedEvent.subject,
              startDateTime: updatedEvent.start.dateTime,
              endDateTime: updatedEvent.end.dateTime,
              organizer: updatedEvent.organizer
            };

            meetLink = updatedEvent.webLink;
            console.log(`[AZURE INTERVIEW] Updated predefined block ${eventId}`);
          } catch (error) {
            console.error('[AZURE INTERVIEW] Error updating block:', error);
            if (isAuthError(error)) {
              try {
                const newToken = await refreshAzureAccessToken(fastify.prisma, azureAccount);
                const updatedEvent = await updateAzureCalendarEvent(
                  newToken,
                  eventId,
                  `Interview Scheduled - ${candidateName}`,
                  description || `Interview with ${candidateName}`,
                  allParticipants,
                  startTime,
                  endTime,
                  organizationTimezone
                );

                calendarEvent = {
                  id: updatedEvent.id,
                  webLink: updatedEvent.webLink,
                  subject: updatedEvent.subject,
                  startDateTime: updatedEvent.start.dateTime,
                  endDateTime: updatedEvent.end.dateTime,
                  organizer: updatedEvent.organizer
                };

                meetLink = updatedEvent.webLink;
                console.log('[AZURE INTERVIEW] Updated block after token refresh');
              } catch (retryErr) {
                return reply.status(400).send({
                  success: false,
                  error: "Failed to update predefined interview block.",
                  details: retryErr.message,
                });
              }
            } else {
              return reply.status(400).send({
                success: false,
                error: "Failed to update predefined interview block.",
                details: error.message,
              });
            }
          }
        } else {
          // Create new Teams meeting or calendar event
          try {
            const result = await createMeetingWithRetry(fastify.prisma, azureAccount, accessToken, {
              participantEmails: allParticipants,
              title: improvedTitle,
              description,
              startTime,
              endTime,
              timezone: organizationTimezone
            });

            teamsMeeting = result.teamsMeeting;
            calendarEvent = result.calendarEvent;
            meetLink = result.meetLink;
          } catch (error) {
            console.error('[AZURE INTERVIEW] Meeting creation failed:', error);
            return reply.status(400).send({
              success: false,
              error: "Failed to create meeting. Both Teams and Calendar creation failed.",
              details: error.message
            });
          }
        }

        // Step 6: Update interview block name if provided (background)
        if (interviewBlockId && interviewBlockId !== eventId) {
          const newBlockTitle = jobTitle
            ? `Interview for ${jobTitle} - ${candidateName} (${interviewType})`
            : `Interview with ${candidateName} (${interviewType})`;
          updateAzureCalendarEventName(accessToken, interviewBlockId, newBlockTitle)
            .catch(error => console.warn('[AZURE INTERVIEW] Calendar update failed:', error.message));
        }

        // Step 7: Build interview data
        const duration = Math.round((new Date(endTime) - new Date(startTime)) / (1000 * 60));
        const interviewData = buildInterviewDataObject({
          candidateId,
          jobId,
          jobTitle,
          organizationId: request.user.organizationId,
          organizationName,
          interviewerId: request.user.id,
          title: improvedTitle,
          description,
          startTime,
          duration,
          meetLink,
          interviewType,
          candidateEmail: finalCandidateEmail,
          candidateName,
          interviewBlockId,
          participantEmails: allParticipants,
          predefinedBlockBooked: isUpdatingExistingBlock,
          originalEventId: isUpdatingExistingBlock ? eventId : null,
          timezone: organizationTimezone,
          createdBy: request.user.id,
          teamsMetadata: teamsMeeting,
          calendarMetadata: calendarEvent,
          azureEventId: calendarEvent?.id || teamsMeeting?.id
        });

        console.log('[AZURE INTERVIEW] Interview data prepared');

        // Step 8: Create level attempt + candidate interview + update attempt in a single transaction
        const { levelAttempt, candidateInterview } = await createInterviewWithTransaction(
          fastify.prisma,
          candidateId,
          {
            candidateId,
            organizationId: request.user.organizationId,
            createdBy: request.user.id,
            jobId,
            jobTitle,
            interviewData,
            eventId: calendarEvent?.id || teamsMeeting?.id,
            participantEmails: allParticipants,
            candidateEmail: finalCandidateEmail,
            candidateName,
            timezone: organizationTimezone,
            scheduledDateTime: startTime
          }
        );

        console.log('[AZURE INTERVIEW] Interview created atomically - attempt:', levelAttempt.id, 'interview:', candidateInterview.id);

        // Step 11: Prepare and send response
        const responseData = {
          success: true,
          message: isUpdatingExistingBlock
            ? "Predefined interview block booked successfully"
            : teamsMeeting
              ? "Microsoft Teams interview created successfully"
              : "Outlook calendar event created successfully (Teams meeting unavailable)",
          data: {
            levelAttemptId: levelAttempt.id,
            candidateInterviewId: candidateInterview.id,
            interviewType: 'microsoft',
            azureEventId: calendarEvent?.id || teamsMeeting?.id,
            meetLink: meetLink,
            htmlLink: calendarEvent?.webLink,
            candidateName,
            interviewBlockUpdated: !!interviewBlockId,
            predefinedBlockBooked: isUpdatingExistingBlock,
            bookedEventId: isUpdatingExistingBlock ? eventId : null,
            timezone: organizationTimezone,
            details: interviewData,
            meetingType: teamsMeeting ? 'teams' : 'calendar',
            hasTeamsMeeting: !!teamsMeeting
          }
        };

        reply.send(responseData);

        // Step 12: Handle bot creation asynchronously (non-blocking)
        if (shouldCreateBot(meetLink)) {
          const botPromise = createBotAsync(meetLink, {
            levelAttemptId: levelAttempt.id,
            candidateName,
            jobId,
            jobTitle,
            organizationId: request.user.organizationId,
            participantCount: allParticipants.length,
            timezone: organizationTimezone,
            scheduledDateTime: startTime,
            duration
          }, 'microsoft');

          // Handle bot creation and subsequent DB update separately
          botPromise.then(async (bot) => {
            if (bot) {
              try {
                await updateRecordsWithBotDetails(
                  fastify.prisma,
                  levelAttempt.id,
                  candidateInterview.id,
                  bot,
                  interviewData
                );
              } catch (dbError) {
                console.error('[AZURE INTERVIEW] Bot created but failed to update DB records:', dbError.message);
                try {
                  const latest = await fastify.prisma.candidateInterview.findUnique({ where: { id: candidateInterview.id } });
                  await fastify.prisma.candidateInterview.update({
                    where: { id: candidateInterview.id },
                    data: {
                      metadata: {
                        ...(latest?.metadata || {}),
                        botCreated: true,
                        dbUpdateFailed: true,
                        dbUpdateError: dbError?.message || 'Unknown error',
                        dbUpdateFailedAt: new Date().toISOString()
                      }
                    }
                  });
                } catch (flagError) {
                  console.error('[AZURE INTERVIEW] Failed to flag dbUpdateFailed in DB:', flagError.message);
                }
              }
            }
          }).catch(async (error) => {
            console.error('[AZURE INTERVIEW] Error in background bot creation:', error);
            try {
              const latest = await fastify.prisma.candidateInterview.findUnique({ where: { id: candidateInterview.id } });
              await fastify.prisma.candidateInterview.update({
                where: { id: candidateInterview.id },
                data: {
                  metadata: {
                    ...(latest?.metadata || {}),
                    botCreationFailed: true,
                    botCreationError: error?.message || 'Unknown error',
                    botCreationFailedAt: new Date().toISOString()
                  }
                }
              });
              console.warn(`[AZURE INTERVIEW] Flagged CandidateInterview ${candidateInterview.id} with botCreationFailed`);
            } catch (dbError) {
              console.error('[AZURE INTERVIEW] Failed to flag botCreationFailed in DB:', dbError.message);
            }
          });
        }

        // Step 13: Send emails asynchronously (non-blocking)
        sendEmailsAsync({
          candidateEmail: finalCandidateEmail,
          candidateName,
          title: improvedTitle,
          description,
          scheduledDateTime: startTime,
          duration,
          meetLink,
          organization: organizationName,
          organizationId: request.user.organizationId,
          jobTitle,
          participantEmails: allParticipants,
          timezone: organizationTimezone
        }, 'microsoft');

        console.log('[AZURE INTERVIEW] Interview creation completed successfully');
      } catch (error) {
        console.error("[AZURE INTERVIEW] Error creating interview:", error);
        return reply.status(500).send({
          success: false,
          error: "Failed to create interview",
          details: error.message
        });
      }
    }
  );

  // GET AVAILABLE DATES - AZURE CALENDAR
  fastify.get(
    "/available-dates/azure",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const { days = 30 } = request.query;

        // Get Azure account using service
        const azureAccount = await getAzureAccount(fastify.prisma, request.user.id);

        if (!azureAccount) {
          return reply.send({
            success: false,
            error: "No Azure account linked. Please connect your Azure account first.",
            needsConnection: true,
            provider: 'azure',
            interviewBlocks: [],
            available: [],
            scheduled: [],
            count: 0,
            hasCalendarAccess: false
          });
        }

        // Get fresh access token
        let accessToken;
        try {
          accessToken = await getFreshAzureAccessToken(fastify.prisma, request.user.id);
        } catch (error) {
          console.error('Error getting fresh Azure token:', error);

          if (error.message === 'AZURE_RECONNECTION_REQUIRED') {
            return reply.send({
              success: false,
              error: "Azure account needs to be reconnected. Please disconnect and reconnect your Microsoft account.",
              needsReconnection: true,
              provider: 'azure',
              interviewBlocks: [],
              available: [],
              scheduled: [],
              count: 0,
              hasCalendarAccess: false,
              errorCode: 'RECONNECTION_REQUIRED'
            });
          }

          return reply.send({
            success: false,
            error: "Failed to get valid Azure token. Please reconnect.",
            needsReconnection: true,
            provider: 'azure',
            interviewBlocks: [],
            available: [],
            scheduled: [],
            count: 0,
            hasCalendarAccess: false
          });
        }

        try {
          const interviewBlocks = await getAzureCalendarEvents(accessToken, days);

          // Format the available dates
          const availableDates = interviewBlocks.map((event) => ({
            id: event.id,
            summary: event.subject,
            start: event.start.dateTime,
            end: event.end.dateTime,
            description: event.bodyPreview,
            attendees: event.attendees || [],
            isAvailable: !event.subject?.toLowerCase().includes('scheduled'),
            meetLink: event.onlineMeetingUrl || null,
          }));

          reply.send({
            success: true,
            provider: 'azure',
            interviewBlocks: availableDates,
            available: availableDates.filter(block => block.isAvailable),
            scheduled: availableDates.filter(block => !block.isAvailable),
            count: availableDates.length,
            hasCalendarAccess: true
          });
        } catch (calendarError) {
          console.error("Calendar access error (first attempt):", calendarError);
          // If auth related, refresh and retry once
          if (isAuthError(calendarError)) {
            try {
              const newToken = await refreshAzureAccessToken(fastify.prisma, azureAccount);
              const interviewBlocks = await getAzureCalendarEvents(newToken, days);

              const availableDates = interviewBlocks.map((event) => ({
                id: event.id,
                summary: event.subject,
                start: event.start.dateTime,
                end: event.end.dateTime,
                description: event.bodyPreview,
                attendees: event.attendees || [],
                isAvailable: !event.subject?.toLowerCase().includes('scheduled'),
                meetLink: event.onlineMeetingUrl || null,
              }));

              return reply.send({
                success: true,
                provider: 'azure',
                interviewBlocks: availableDates,
                available: availableDates.filter(block => block.isAvailable),
                scheduled: availableDates.filter(block => !block.isAvailable),
                count: availableDates.length,
                hasCalendarAccess: true
              });
            } catch (retryErr) {
              console.error('Calendar access retry failed:', retryErr);
            }
          }

          reply.send({
            success: true,
            provider: 'azure',
            interviewBlocks: [],
            available: [],
            scheduled: [],
            count: 0,
            hasCalendarAccess: false,
            errorMessage: calendarError.message,
            message: "Calendar access not available. You can still create interviews manually."
          });
        }
      } catch (error) {
        console.error("Error fetching Azure interview blocks:", error);
        reply.send({
          success: false,
          error: "Failed to fetch Azure interview blocks from calendar",
          details: error.message,
          provider: 'azure',
          interviewBlocks: [],
          available: [],
          scheduled: [],
          count: 0,
          hasCalendarAccess: false
        });
      }
    });

  await microsoftManagementRoutes(fastify);
}