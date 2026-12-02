import { google } from "googleapis";
import googleManagementRoutes from "./management/google-management.js";

// Import modular services
import {
  validateInterviewTiming,
  validateParticipantEmails,
  fetchAndValidateInterviewData,
  buildParticipantList,
  buildInterviewTitle,
  buildInterviewDataObject
} from '../../services/interview/googleInterview/validation.js';

import {
  createInterviewWithTransaction,
  updateRecordsWithBotDetails
} from '../../services/interview/googleInterview/database.js';

import {
  createGoogleCalendarClient,
  updateGoogleCalendarEvent,
  getCalendarEvent,
  createCalendarEvent,
  updateCalendarEvent,
  extractMeetLink
} from '../../services/interview/googleInterview/calendarService.js';

import {
  shouldCreateBot,
  createBotAsync
} from '../../services/interview/common/botService.js';

import {
  sendEmailsAsync
} from '../../services/interview/common/emailService.js';

export default async function googleInterviewRoutes(fastify) {



  // 2. CREATE GOOGLE CALENDAR INTERVIEW
  fastify.post(
    "/create/google",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.checkOAuthProvider("google"),
        fastify.requirePermission('jobs', 'write'),
      ],
     
    },
    async (request, reply) => {
      const startTimer = Date.now();
      
      try {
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

        console.log('[GOOGLE INTERVIEW] Creating interview for candidate:', candidateId);

        // Step 1: Validate timing
        const { duration } = validateInterviewTiming(startTime, endTime);

        // Step 2: Validate participant emails
        const validParticipantEmails = validateParticipantEmails(participantEmails);

        // Step 3: Fetch and validate data
        const validatedData = await fetchAndValidateInterviewData(fastify.prisma, {
          candidateId,
          jobId,
          organizationId: request.user.organizationId
        });

        const { candidate, jobTitle, organizationTimezone, organizationName } = validatedData;
        const candidateName = `${candidate.firstName} ${candidate.lastName}`;

        // Step 4: Build participant list and title
        const allParticipants = buildParticipantList(
          candidate.email,
          validParticipantEmails
        );
        const improvedTitle = buildInterviewTitle(jobTitle, candidateName);

        // Step 5: Create Google calendar client
        let calendar;
        try {
          calendar = createGoogleCalendarClient(fastify.prisma, request.oauthAccount);
        } catch (calendarError) {
          console.error('[GOOGLE INTERVIEW] Calendar client error:', calendarError);
          return reply.status(401).send({
            success: false,
            error: "Google calendar authentication failed. Please reconnect your account.",
            needsReconnection: true
          });
        }

        // Step 6: Create or update calendar event
        let createdEvent;
        let isUpdatingExistingBlock = false;

        if (eventId) {
          isUpdatingExistingBlock = true;
          
          try {
            const existingEvent = await getCalendarEvent(calendar, eventId);

            if (!existingEvent?.data) {
              return reply.status(404).send({
                success: false,
                error: "Predefined interview block not found. It may have been deleted.",
              });
            }

            createdEvent = await updateCalendarEvent(calendar, eventId, {
              title: improvedTitle,
              description: description || `Interview with ${candidateName} for ${jobTitle}`,
              startTime,
              endTime,
              timezone: organizationTimezone,
              attendees: allParticipants,
              organizationTimezone,
              existingEvent
            });

            console.log(`[GOOGLE INTERVIEW] Updated predefined block ${eventId}`);
          } catch (error) {
            console.error('[GOOGLE INTERVIEW] Error updating block:', error);
            return reply.status(400).send({
              success: false,
              error: error.message.includes('timeout') 
                ? "Google Calendar operation timed out. Please try again."
                : "Failed to update predefined interview block.",
              details: error.message,
            });
          }
        } else {
          try {
            createdEvent = await createCalendarEvent(calendar, {
              title: improvedTitle,
              description: description || `Interview with ${candidateName} for ${jobTitle}`,
              startTime,
              endTime,
              timezone: organizationTimezone,
              attendees: allParticipants,
              organizationTimezone
            });

            console.log('[GOOGLE INTERVIEW] Created new calendar event');
          } catch (error) {
            console.error('[GOOGLE INTERVIEW] Error creating event:', error);
            return reply.status(500).send({
              success: false,
              error: error.message.includes('timeout')
                ? "Google Calendar operation timed out. Please try again."
                : "Failed to create Google Calendar event",
              details: error.message,
            });
          }
        }

        // Step 7: Update interview block name if provided (background)
        if (interviewBlockId && interviewBlockId !== eventId) {
          const newBlockTitle = jobTitle
            ? `Interview for ${jobTitle} - ${candidateName} (${interviewType})`
            : `Interview with ${candidateName} (${interviewType})`;
          updateGoogleCalendarEvent(calendar, interviewBlockId, newBlockTitle)
            .catch(error => console.error('[GOOGLE INTERVIEW] Block update failed:', error));
        }

        // Step 8: Extract meet link
        const meetLink = extractMeetLink(createdEvent);

        // Step 9: Build interview data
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
          googleEventId: createdEvent.data.id,
          candidateEmail: candidate.email,
          candidateName,
          interviewBlockId,
          participantEmails: allParticipants,
          predefinedBlockBooked: isUpdatingExistingBlock,
          originalEventId: isUpdatingExistingBlock ? eventId : null,
          timezone: organizationTimezone,
          createdBy: request.user.id
        });

        console.log('[GOOGLE INTERVIEW] Interview data prepared');

        // Step 10: Create level attempt + candidate interview + update attempt in a single transaction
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
            eventId: createdEvent.data.id,
            participantEmails: allParticipants,
            candidateEmail: candidate.email,
            candidateName,
            timezone: organizationTimezone,
            scheduledDateTime: startTime
          }
        );

        console.log('[GOOGLE INTERVIEW] Interview created atomically - attempt:', levelAttempt.id, 'interview:', candidateInterview.id);

        // Step 13: Prepare response data
        const responseData = {
          levelAttemptId: levelAttempt.id,
          candidateInterviewId: candidateInterview.id,
          interviewType: 'google',
          googleEventId: createdEvent.data.id,
          meetLink,
          htmlLink: createdEvent.data.htmlLink,
          candidateName,
          interviewBlockUpdated: !!interviewBlockId,
          predefinedBlockBooked: isUpdatingExistingBlock,
          bookedEventId: isUpdatingExistingBlock ? eventId : null,
          timezone: organizationTimezone,
          details: interviewData,
          processingTime: `${Date.now() - startTimer}ms`
        };

        // Step 14: Send response immediately
        reply.send({
          success: true,
          message: isUpdatingExistingBlock 
            ? "Predefined interview block booked successfully" 
            : "Google Calendar interview created successfully",
          data: responseData
        });

        // Step 15: Handle bot creation asynchronously (non-blocking)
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
          }, 'google');

          // Update records with bot details in background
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
                console.error('[GOOGLE INTERVIEW] Bot created but failed to update DB records:', dbError.message);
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
                  console.error('[GOOGLE INTERVIEW] Failed to flag dbUpdateFailed in DB:', flagError.message);
                }
              }
            }
          }).catch(async (error) => {
            console.error('[GOOGLE INTERVIEW] Error in background bot creation:', error);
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
              console.warn(`[GOOGLE INTERVIEW] Flagged CandidateInterview ${candidateInterview.id} with botCreationFailed`);
            } catch (dbError) {
              console.error('[GOOGLE INTERVIEW] Failed to flag botCreationFailed in DB:', dbError.message);
            }
          });
        }

        // Step 16: Send emails asynchronously (non-blocking)
        sendEmailsAsync({
          candidateEmail: candidate.email,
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
        }, 'google');
      } catch (error) {
        console.error("Error creating Google Calendar interview:", error);
        
        // Handle specific error types
        let errorMessage = "Failed to create Google Calendar interview";
        let statusCode = 500;
        
        if (error.message.includes('timeout')) {
          errorMessage = "Google Calendar operation timed out. Please try again.";
          statusCode = 408;
        } else if (error.code === 401 || error.code === 403) {
          errorMessage = "Google Calendar access denied. Please reconnect your Google account.";
          statusCode = 401;
        } else if (error.code === 404) {
          errorMessage = "Google Calendar or event not found.";
          statusCode = 404;
        } else if (error.code === 409) {
          errorMessage = "Calendar conflict detected. Please choose a different time.";
          statusCode = 409;
        } else if (error.name === 'PrismaClientKnownRequestError') {
          errorMessage = "Database error occurred while creating interview.";
          statusCode = 500;
        }

        reply.status(statusCode).send({
          success: false,
          error: errorMessage,
          details: process.env.NODE_ENV === 'development' ? error.message : undefined,
          processingTime: `${Date.now() - startTimer}ms`
        });
      }
    }
  );


  // GET AVAILABLE DATES - GOOGLE CALENDAR
  fastify.get(
    "/available-dates/google",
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

        // Get Google OAuth account
        const googleAccount = await fastify.prisma.oauthAccount.findFirst({
          where: {
            userId: request.user.id,
            provider: 'google',
          },
        });

        if (!googleAccount) {
          return reply.status(403).send({
            success: false,
            error: "No Google account linked. Please connect your Google account first.",
            needsConnection: true,
            provider: 'google'
          });
        }

        if (!googleAccount.refreshToken) {
          return reply.status(401).send({
            success: false,
            error: "No refresh token available. Please reconnect your Google account.",
            needsReconnection: true,
            provider: 'google'
          });
        }

        // Create calendar client using service (handles auto-refresh)
        let calendar;
        try {
          calendar = createGoogleCalendarClient(fastify.prisma, googleAccount);
        } catch (clientError) {
          console.error('[GOOGLE INTERVIEW] Calendar client error:', clientError);
          return reply.status(401).send({
            success: false,
            error: "Failed to create Google Calendar client. Please reconnect your account.",
            needsReconnection: true,
            provider: 'google',
            details: clientError.message
          });
        }

        // Get events from the specified number of days
        const timeMin = new Date();
        const timeMax = new Date();
        timeMax.setDate(timeMax.getDate() + days);

        let response;
        try {
          response = await calendar.events.list({
            calendarId: "primary",
            timeMin: timeMin.toISOString(),
            timeMax: timeMax.toISOString(),
            q: "interview block",
            singleEvents: true,
            orderBy: "startTime",
          });
        } catch (calendarError) {
          console.error("Error fetching Google Calendar events:", calendarError);
          
          // Handle specific calendar API errors
          if (calendarError.code === 401) {
            return reply.status(401).send({
              success: false,
              error: "Google Calendar access denied. Token may be invalid. Please reconnect your Google account.",
              needsReconnection: true,
              provider: 'google'
            });
          }
          
          if (calendarError.code === 403) {
            return reply.status(403).send({
              success: false,
              error: "Google Calendar access forbidden. Please check your Google account permissions.",
              needsReconnection: true,
              provider: 'google'
            });
          }
          
          throw calendarError;
        }

        const interviewBlocks = response.data.items || [];

        // Format the available dates
        const availableDates = interviewBlocks.map((event) => ({
          id: event.id,
          summary: event.summary,
          start: event.start.dateTime || event.start.date,
          end: event.end.dateTime || event.end.date,
          description: event.description,
          attendees: event.attendees || [],
          isAvailable: !event.summary?.toLowerCase().includes('scheduled'),
          meetLink:
            event.hangoutLink ||
            event.conferenceData?.entryPoints?.find(
              (ep) => ep.entryPointType === "video"
            )?.uri,
        }));
        
        reply.send({
          success: true,
          provider: 'google',
          interviewBlocks: availableDates,
          available: availableDates.filter(block => block.isAvailable),
          scheduled: availableDates.filter(block => !block.isAvailable),
          count: availableDates.length,
        });
      } catch (error) {
        console.error("Error fetching Google interview blocks:", error);
        reply.status(500).send({
          success: false,
          error: "Failed to fetch Google interview blocks from calendar",
          details: error.message,
        });
      }
    }
  );

  await googleManagementRoutes(fastify);

}
