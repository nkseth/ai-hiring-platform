/**
 * Google Interview Database Service
 * Handles all database operations for Google Calendar interviews
 */

import { createLevelAttempt, findStageProgressForStage } from '../../utils/attemptService.js';
import { 
  buildGoogleInterviewMetadata, 
  updateMetadataWithInterviewRecord,
  updateMetadataWithBotDetails 
} from './metadataBuilder.js';

/**
 * Create interview level attempt
 * @param {PrismaClient} prisma - Database client (or transaction client)
 * @param {Number} candidateId - Candidate ID
 * @param {Object} interviewData - Interview data
 * @returns {Promise<LevelAttempt>} - Created attempt
 */
export async function createInterviewLevelAttempt(prisma, candidateId, interviewData) {
  try {
    // Find LevelProgress for INTERVIEW stage
    const stageProgress = await findStageProgressForStage(prisma, candidateId, 'INTERVIEW');

    if (!stageProgress) {
      throw new Error(`No IN_PROGRESS StageProgress found for INTERVIEW stage for candidate ${candidateId}`);
    }

    // Build comprehensive metadata
    const comprehensiveMetadata = buildGoogleInterviewMetadata(interviewData, interviewData.timezone);

    // Create the attempt with comprehensive metadata
    return await createLevelAttempt(prisma, {
      stageProgressId: stageProgress.id,
      candidateId: Number(candidateId),
      jobId: Number(interviewData.jobId),
      organizationId: Number(interviewData.organizationId),
      attemptType: 'INTERVIEW',
      metadata: comprehensiveMetadata,
      stageProgressDetails: {
        stageProgressId: stageProgress.id,
        stageName: stageProgress.stage?.stageName || stageProgress.name,
        stageType: stageProgress.stageType,
      }
    });
  } catch (error) {
    console.error('[GOOGLE INTERVIEW] Error creating interview level attempt:', error);
    throw error;
  }
}

/**
 * Create CandidateInterview record
 * @param {PrismaClient} prisma - Database client
 * @param {Object} params - Interview parameters
 * @returns {Promise<CandidateInterview>} - Created interview record
 */
export async function createCandidateInterviewRecord(prisma, {
  candidateId,
  organizationId,
  createdBy,
  jobId,
  jobTitle,
  interviewData,
  attemptId,
  eventId,
  participantEmails,
  candidateEmail,
  candidateName,
  timezone,
  scheduledDateTime
}) {
  try {
    return await prisma.candidateInterview.create({
      data: {
        candidateId: Number(candidateId),
        organizationId: Number(organizationId),
        createdBy,
        interviewType: 'google',
        jobId: Number(jobId),
        jobTitle,
        status: 'SCHEDULED',
        metadata: interviewData,
        eventId,
        participantEmails,
        candidateEmail,
        candidateName,
        timezone,
        scheduledDateTime,
        attemptId
      }
    });
  } catch (error) {
    console.error('[GOOGLE INTERVIEW] Error creating candidate interview record:', error);
    throw error;
  }
}

/**
 * Update attempt metadata with candidateInterview ID
 * @param {PrismaClient} prisma - Database client
 * @param {Number} attemptId - Level attempt ID
 * @param {Object} candidateInterview - Created interview record
 * @returns {Promise<void>}
 */
export async function updateAttemptWithInterviewRecord(prisma, attemptId, candidateInterview) {
  try {
    // Get current attempt metadata
    const currentAttempt = await prisma.levelAttempt.findUnique({
      where: { id: attemptId },
      select: { metaData: true }
    });

    const currentMetadata = currentAttempt?.metaData || {};

    // Update metadata with interview record
    const updatedMetadata = updateMetadataWithInterviewRecord(currentMetadata, candidateInterview);

    // Save to database
    await prisma.levelAttempt.update({
      where: { id: attemptId },
      data: { metaData: updatedMetadata }
    });

    console.log(`[GOOGLE INTERVIEW] Updated attempt ${attemptId} with interview record ${candidateInterview.id}`);
  } catch (error) {
    console.error('[GOOGLE INTERVIEW] Error updating attempt with interview record:', error);
    throw error;
  }
}

/**
 * Update records with bot details (background operation)
 * @param {PrismaClient} prisma - Database client
 * @param {Number} attemptId - Level attempt ID
 * @param {Number} candidateInterviewId - CandidateInterview ID
 * @param {Object} bot - Recall.ai bot object
 * @param {Object} interviewData - Interview data
 * @returns {Promise<void>}
 */
export async function updateRecordsWithBotDetails(prisma, attemptId, candidateInterviewId, bot, interviewData) {
  try {
    // Get current attempt metadata
    const currentAttempt = await prisma.levelAttempt.findUnique({
      where: { id: attemptId },
      select: { metaData: true }
    });

    const currentMetadata = currentAttempt?.metaData || {};

    // Update metadata with bot details
    const updatedMetadata = updateMetadataWithBotDetails(currentMetadata, bot, interviewData);

    // Pre-fetch candidateInterview metadata to avoid read-then-write race inside Promise.all
    const existingCandidateInterview = await prisma.candidateInterview.findUnique({
      where: { id: candidateInterviewId },
      select: { metadata: true }
    });
    const existingMetadata = existingCandidateInterview?.metadata || {};

    // Update both records in parallel
    await Promise.all([
      prisma.levelAttempt.update({
        where: { id: attemptId },
        data: { metaData: updatedMetadata }
      }),
      prisma.candidateInterview.update({
        where: { id: candidateInterviewId },
        data: {
          recallBotId: bot.id,
          recallBotStatus: bot.status_changes?.[0]?.code || 'created',
          recallBotScheduledAt: new Date(),
          metadata: {
            ...existingMetadata,
            recallBot: {
              id: bot.id,
              status: bot.status_changes?.[0]?.code || 'created',
              joinUrl: bot.join_url || null,
              videoUrl: bot.video_url || null,
              scheduledAt: bot.scheduled_at || null,
              createdAt: new Date().toISOString()
            }
          }
        }
      })
    ]);

    console.log(`[GOOGLE INTERVIEW] Updated records with bot ${bot.id}`);
  } catch (error) {
    console.error('[GOOGLE INTERVIEW] Error updating records with bot details:', error);
    // Don't throw - this is a background operation
  }
}

/**
 * Create interview with transaction — wraps levelAttempt + candidateInterview + attempt update
 * in a single Prisma transaction to prevent orphaned records.
 * @param {PrismaClient} prisma - Database client
 * @param {Number} candidateId - Candidate ID
 * @param {Object} interviewParams - Parameters for candidateInterview creation
 * @returns {Promise<{levelAttempt, candidateInterview}>}
 */
export async function createInterviewWithTransaction(prisma, candidateId, interviewParams) {
  return await prisma.$transaction(async (tx) => {
    const levelAttempt = await createInterviewLevelAttempt(tx, candidateId, interviewParams.interviewData);

    const candidateInterview = await createCandidateInterviewRecord(tx, {
      ...interviewParams,
      attemptId: levelAttempt.id,
    });

    await updateAttemptWithInterviewRecord(tx, levelAttempt.id, candidateInterview);

    return { levelAttempt, candidateInterview };
  });
}
