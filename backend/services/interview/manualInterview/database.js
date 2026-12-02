/**
 * Manual Interview Database Service
 * Handles database operations for manual interview creation
 */

import { createLevelAttempt, findStageProgressForStage } from "../../utils/attemptService.js";
import { buildManualInterviewMetadata, updateMetadataWithBotDetails, updateMetadataWithInterviewRecord } from "./metadataBuilder.js";

/**
 * Create level attempt for interview with comprehensive metadata
 * 
 * @param {Object} prisma - Prisma client
 * @param {number} candidateId - Candidate ID
 * @param {Object} interviewData - Interview data
 * @param {Object|null} botDetails - Bot details (optional)
 * @param {Object|null} candidateInterviewDetails - CandidateInterview details (optional)
 * @returns {Promise<Object>} Created level attempt
 */
export async function createInterviewLevelAttempt(prisma, candidateId, interviewData, botDetails = null, candidateInterviewDetails = null) {
  try {
    // Find LevelProgress for INTERVIEW stage
    const stageProgress = await findStageProgressForStage(prisma, candidateId, 'INTERVIEW');

    if (!stageProgress) {
      throw new Error(`No IN_PROGRESS StageProgress found for INTERVIEW stage for candidate ${candidateId}`);
    }

    // Build comprehensive metadata
    const comprehensiveMetadata = buildManualInterviewMetadata(interviewData, botDetails, candidateInterviewDetails);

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
    console.error('[MANUAL INTERVIEW] Error creating level attempt:', error);
    throw error;
  }
}

/**
 * Create CandidateInterview record
 * 
 * @param {Object} prisma - Prisma client
 * @param {Object} params - Interview parameters
 * @returns {Promise<Object>} Created CandidateInterview record
 */
export async function createCandidateInterviewRecord(prisma, params) {
  const {
    candidateId,
    organizationId,
    createdBy,
    jobId,
    jobTitle,
    interviewData,
    attemptId,
    participantEmails,
    candidateEmail,
    candidateName,
    timezone,
    scheduledDateTime
  } = params;

  return await prisma.candidateInterview.create({
    data: {
      candidateId: Number(candidateId),
      organizationId: Number(organizationId),
      createdBy,
      interviewType: 'manual',
      jobId: Number(jobId),
      jobTitle,
      status: 'SCHEDULED',
      metadata: interviewData,
      attemptId,
      participantEmails,
      candidateEmail,
      candidateName,
      timezone,
      scheduledDateTime
    }
  });
}

/**
 * Update level attempt metadata with CandidateInterview details
 * 
 * @param {Object} prisma - Prisma client
 * @param {number} levelAttemptId - Level attempt ID
 * @param {Object} candidateInterview - CandidateInterview record
 */
export async function updateAttemptWithInterviewRecord(prisma, levelAttemptId, candidateInterview) {
  try {
    // Get current attempt metadata
    const currentAttempt = await prisma.levelAttempt.findUnique({
      where: { id: levelAttemptId },
      select: { metaData: true }
    });

    const currentMetadata = currentAttempt?.metaData || {};

    // Update metadata with CandidateInterview details
    const updatedMetadata = updateMetadataWithInterviewRecord(currentMetadata, candidateInterview);

    // Update the attempt
    await prisma.levelAttempt.update({
      where: { id: levelAttemptId },
      data: { metaData: updatedMetadata }
    });

    console.log(`[MANUAL INTERVIEW] Updated attempt ${levelAttemptId} with interview record ${candidateInterview.id}`);
  } catch (error) {
    console.error('[MANUAL INTERVIEW] Error updating attempt with interview record:', error);
    throw error;
  }
}

/**
 * Update interview records with bot details (background operation)
 * 
 * @param {Object} prisma - Prisma client
 * @param {number} levelAttemptId - Level attempt ID
 * @param {number} candidateInterviewId - CandidateInterview ID
 * @param {Object} bot - Bot details from Recall.ai
 * @param {Object} interviewData - Original interview data
 */
export async function updateRecordsWithBotDetails(prisma, levelAttemptId, candidateInterviewId, bot, interviewData) {
  try {
    // Get current attempt metadata
    const currentAttempt = await prisma.levelAttempt.findUnique({
      where: { id: levelAttemptId },
      select: { metaData: true }
    });

    const currentMetadata = currentAttempt?.metaData || {};

    // Update attempt metadata with bot details
    const updatedMetadata = updateMetadataWithBotDetails(currentMetadata, bot);

    // Update both records in parallel
    await Promise.all([
      prisma.levelAttempt.update({
        where: { id: levelAttemptId },
        data: { metaData: updatedMetadata }
      }),
      prisma.candidateInterview.update({
        where: { id: candidateInterviewId },
        data: {
          recallBotId: bot.id,
          recallBotStatus: bot.status_changes?.[0]?.code || 'created',
          recallBotScheduledAt: new Date(),
          metadata: {
            ...interviewData,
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

    console.log(`[MANUAL INTERVIEW] Updated records with bot ${bot.id}`);
  } catch (error) {
    console.error('[MANUAL INTERVIEW] Error updating records with bot info:', error);
    throw error;
  }
}
