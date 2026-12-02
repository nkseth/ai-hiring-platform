/**
 * Advance candidate to the next hiring-flow stage.
 * Flat model: complete current stage → open next stage (no levels).
 */

import { cancelScheduledAttemptsForStage } from '../scheduling/cancelScheduledAttempts.js';

export async function advanceCandidateStage(prisma, candidateId, config = {}) {
  const { skip = false, feedbackNotes, levelScore, stageScore: stageScoreInput } = config;
  const score = stageScoreInput !== undefined ? stageScoreInput : levelScore;
  let skippedStageProgressId = null;

  if (score !== undefined && score !== null) {
    if (typeof score !== 'number') {
      throw new Error('stageScore must be a number');
    }
    if (score < 0 || score > 100) {
      throw new Error('stageScore must be between 0 and 100');
    }
  }

  const status = skip ? 'SKIPPED' : 'COMPLETED';

  const result = await prisma.$transaction(async (tx) => {
    const candidateProgress = await tx.candidateProgress.findUnique({
      where: { jobUserId: Number(candidateId) },
      select: {
        id: true,
        currentStageId: true,
        hiringFlowId: true,
        status: true,
      },
    });

    if (!candidateProgress) {
      throw new Error('Candidate progress not found');
    }

    const currentStageProgress = await tx.stageProgress.findFirst({
      where: {
        candidateProgressId: candidateProgress.id,
        stageId: candidateProgress.currentStageId,
      },
      select: {
        id: true,
        stageId: true,
        status: true,
      },
    });

    if (!currentStageProgress) {
      throw new Error('Current stage progress not found');
    }

    const calculateOverallScore = async () => {
      const result = await tx.stageProgress.aggregate({
        where: {
          candidateProgressId: candidateProgress.id,
          status: 'COMPLETED',
          stageScore: { not: null },
        },
        _avg: { stageScore: true },
      });
      return result._avg.stageScore;
    };

    // Complete / skip current stage
    const stageScore =
      score !== undefined && score !== null
        ? score
        : (
            await tx.levelAttempt.findFirst({
              where: {
                stageProgressId: currentStageProgress.id,
                status: 'COMPLETED',
                attemptScore: { not: null },
              },
              orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
              select: { attemptScore: true },
            })
          )?.attemptScore ?? null;

    await tx.stageProgress.update({
      where: { id: currentStageProgress.id },
      data: {
        status,
        completedAt: new Date(),
        feedbackNotes: feedbackNotes || null,
        stageScore,
      },
    });

    // Close any open attempt on this stage
    await tx.levelAttempt.updateMany({
      where: {
        stageProgressId: currentStageProgress.id,
        status: 'IN_PROGRESS',
      },
      data: {
        status: skip ? 'CANCELED' : 'COMPLETED',
        completedAt: new Date(),
      },
    });

    // Pending SCHEDULED calls need their BullMQ job torn down too — done after
    // the transaction (Redis I/O must not run inside $transaction).
    if (skip) {
      skippedStageProgressId = currentStageProgress.id;
    }

    const currentStageInfo = await tx.hiringFlowStages.findUnique({
      where: { id: candidateProgress.currentStageId },
      select: { stageOrder: true },
    });

    const nextStage = await tx.hiringFlowStages.findFirst({
      where: {
        orgHiringFlowId: candidateProgress.hiringFlowId,
        stageOrder: { gt: currentStageInfo?.stageOrder || 0 },
      },
      select: { id: true, stageName: true, stageType: true },
      orderBy: { stageOrder: 'asc' },
    });

    if (!nextStage) {
      const finalOverallScore = await calculateOverallScore();
      await Promise.all([
        tx.candidateProgress.update({
          where: { id: candidateProgress.id },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
            overallScore: finalOverallScore,
          },
        }),
        tx.jobUser.update({
          where: { id: Number(candidateId) },
          data: {
            overAllScore: finalOverallScore != null ? Math.round(Number(finalOverallScore)) : null,
          },
        }),
      ]);
      return { message: 'Hiring flow completed' };
    }

    const nextStageProgress = await tx.stageProgress.findFirst({
      where: {
        candidateProgressId: candidateProgress.id,
        stageId: nextStage.id,
      },
    });

    if (!nextStageProgress) {
      const finalOverallScore = await calculateOverallScore();
      await Promise.all([
        tx.candidateProgress.update({
          where: { id: candidateProgress.id },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
            overallScore: finalOverallScore,
          },
        }),
        tx.jobUser.update({
          where: { id: Number(candidateId) },
          data: {
            overAllScore: finalOverallScore != null ? Math.round(Number(finalOverallScore)) : null,
          },
        }),
      ]);
      return { message: 'Hiring flow completed' };
    }

    await tx.stageProgress.update({
      where: { id: nextStageProgress.id },
      data: { status: 'IN_PROGRESS', startedAt: new Date() },
    });

    const overallScore = await calculateOverallScore();
    await Promise.all([
      tx.candidateProgress.update({
        where: { id: candidateProgress.id },
        data: { currentStageId: nextStage.id, overallScore },
      }),
      tx.jobUser.update({
        where: { id: Number(candidateId) },
        data: {
          overAllScore: overallScore != null ? Math.round(Number(overallScore)) : null,
          currentStage: nextStage.stageType,
          currentStageUpdatedAt: new Date(),
        },
      }),
    ]);

    return {
      message: skip ? 'Skipped to next stage' : 'Advanced to next stage',
      nextStageId: nextStage.id,
      nextStageName: nextStage.stageName,
    };
  }, {
    timeout: 30000,
  });

  if (skippedStageProgressId) {
    try {
      await cancelScheduledAttemptsForStage(prisma, skippedStageProgressId, {
        reason: feedbackNotes || 'Stage skipped',
      });
    } catch (err) {
      console.error('[advanceCandidateStage] Failed to cancel scheduled calls for skipped stage:', err);
    }
  }

  return result;
}
