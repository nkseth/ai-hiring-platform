import manualManagementRoutes from "./management/manual-management.js";
import { 
  fetchAndValidateInterviewData, 
  buildParticipantList, 
  buildInterviewTitle,
  buildInterviewDataObject 
} from "../../services/interview/manualInterview/validation.js";
import { 
  createInterviewLevelAttempt,
  createCandidateInterviewRecord,
  updateAttemptWithInterviewRecord,
  updateRecordsWithBotDetails 
} from "../../services/interview/manualInterview/database.js";
import { createBotAsync, shouldCreateBot } from "../../services/interview/common/botService.js";
import { sendEmailsAsync } from "../../services/interview/common/emailService.js";

export default async function manualInterviewRoutes(fastify) {

  // 1. CREATE MANUAL INTERVIEW (No calendar integration)
  fastify.post(
    "/create/manual",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
  
    },
    async (request, reply) => {
      try {
        const {
          candidateId,
          jobId,
          title,
          description,
          scheduledDateTime,
          duration = 60,
          meetLink,
          interviewType = "technical",
          participantEmails = []
        } = request.body;

        console.log('[MANUAL INTERVIEW] Creating interview for candidate:', candidateId);

        // Step 1: Fetch and validate all required data
        const validatedData = await fetchAndValidateInterviewData(fastify.prisma, {
          candidateId,
          jobId,
          userId: request.user.id,
          organizationId: request.user.organizationId
        });

        const { candidate, requestUser, jobTitle, organizationTimezone, organizationName } = validatedData;

        // Step 2: Build participant list
        const allParticipants = buildParticipantList(
          candidate.email,
          requestUser.email,
          participantEmails
        );

        // Step 3: Build interview title and data
        const candidateName = `${candidate.firstName} ${candidate.lastName}`;
        const improvedTitle = buildInterviewTitle(title, jobTitle, candidateName);

        const interviewData = buildInterviewDataObject({
          candidateId,
          jobId,
          jobTitle,
          organizationId: request.user.organizationId,
          organizationName,
          interviewerId: request.user.id,
          title: improvedTitle,
          description,
          scheduledDateTime,
          duration,
          meetLink,
          interviewType,
          participantEmails: allParticipants,
          candidateEmail: candidate.email,
          candidateName,
          timezone: organizationTimezone,
          createdBy: request.user.id
        });

        console.log('[MANUAL INTERVIEW] Interview data prepared');

        // Step 4: Create level attempt (without bot/interview record details initially)
        const levelAttempt = await createInterviewLevelAttempt(
          fastify.prisma,
          candidateId,
          interviewData,
          null,
          null
        );

        console.log('[MANUAL INTERVIEW] Level attempt created:', levelAttempt.id);

        // Step 5: Create CandidateInterview record
        const createdCandidateInterview = await createCandidateInterviewRecord(fastify.prisma, {
          candidateId,
          organizationId: request.user.organizationId,
          createdBy: request.user.id,
          jobId,
          jobTitle,
          interviewData,
          attemptId: levelAttempt.id,
          participantEmails: allParticipants,
          candidateEmail: candidate.email,
          candidateName,
          timezone: organizationTimezone,
          scheduledDateTime
        });

        console.log('[MANUAL INTERVIEW] CandidateInterview created:', createdCandidateInterview.id);

        // Step 6: Update attempt metadata with CandidateInterview ID
        await updateAttemptWithInterviewRecord(
          fastify.prisma,
          levelAttempt.id,
          createdCandidateInterview
        );

        console.log('[MANUAL INTERVIEW] Attempt updated with interview record');

        // Step 7: Immediately return response
        const responseData = {
          success: true,
          message: "Manual interview created successfully",
          data: {
            levelAttemptId: levelAttempt.id,
            candidateInterviewId: createdCandidateInterview.id,
            interviewType: 'manual',
            timezone: organizationTimezone,
            details: interviewData
          }
        };

        reply.send(responseData);

        // Step 8: Handle bot creation asynchronously (non-blocking)
        if (meetLink) {
          const botPromise = createBotAsync(meetLink, {
            levelAttemptId: levelAttempt.id,
            candidateName,
            jobId,
            jobTitle,
            organizationId: request.user.organizationId,
            participantCount: allParticipants.length,
            timezone: organizationTimezone,
            scheduledDateTime,
            duration
          }, 'manual');

          // Update records with bot details in background
          botPromise.then(async (bot) => {
            if (bot) {
              try {
                await updateRecordsWithBotDetails(
                  fastify.prisma,
                  levelAttempt.id,
                  createdCandidateInterview.id,
                  bot,
                  interviewData
                );
              } catch (dbError) {
                console.error('[MANUAL INTERVIEW] Bot created but failed to update DB records:', dbError.message);
                try {
                  const latest = await fastify.prisma.candidateInterview.findUnique({ where: { id: createdCandidateInterview.id } });
                  await fastify.prisma.candidateInterview.update({
                    where: { id: createdCandidateInterview.id },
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
                  console.error('[MANUAL INTERVIEW] Failed to flag dbUpdateFailed in DB:', flagError.message);
                }
              }
            }
          }).catch(async (error) => {
            console.error('[MANUAL INTERVIEW] Error in background bot creation:', error);
            try {
              const latest = await fastify.prisma.candidateInterview.findUnique({ where: { id: createdCandidateInterview.id } });
              await fastify.prisma.candidateInterview.update({
                where: { id: createdCandidateInterview.id },
                data: {
                  metadata: {
                    ...(latest?.metadata || {}),
                    botCreationFailed: true,
                    botCreationError: error?.message || 'Unknown error',
                    botCreationFailedAt: new Date().toISOString()
                  }
                }
              });
              console.warn(`[MANUAL INTERVIEW] Flagged CandidateInterview ${createdCandidateInterview.id} with botCreationFailed`);
            } catch (dbError) {
              console.error('[MANUAL INTERVIEW] Failed to flag botCreationFailed in DB:', dbError.message);
            }
          });
        }

        // Step 9: Send emails asynchronously (non-blocking)
        sendEmailsAsync({
          candidateEmail: candidate.email,
          candidateName,
          title: improvedTitle,
          description,
          scheduledDateTime,
          duration,
          meetLink,
          organization: organizationName,
          organizationId: request.user.organizationId,
          participantEmails: allParticipants,
          jobTitle,
          timezone: organizationTimezone
        }, 'manual');

      } catch (error) {
        console.error('[MANUAL INTERVIEW] Error:', error);
        
        const statusCode = error.statusCode || 500;
        reply.status(statusCode).send({
          success: false,
          error: error.message || "Failed to create manual interview",
          details: error.message,
        });
      }
    }
  );

  await manualManagementRoutes(fastify);
  
}
