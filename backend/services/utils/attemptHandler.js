/**
 * Attempt Handler Module (flat hiring flow)
 * Attempts hang on StageProgress — no LevelProgress.
 */

import { getLogger } from '../logging/logger.js';
import prisma from '../../lib/prisma.js';

const logger = getLogger('attempt-handler', 'attemptHandler');

/**
 * Check if all attempts have failed and handle candidate progression.
 */
export async function checkAndHandleAllAttemptsFailed(
    attempt,
    candidateId,
    jobDefinitionId,
    type = 'SCREENING',
    error,
    prismaClient = prisma
) {
    try {
        if (!prismaClient) {
            logger.error({ candidateId, jobDefinitionId, type }, 'Prisma client was undefined in checkAndHandleAllAttemptsFailed, falling back to default client');
            prismaClient = prisma;
        }

        const hasCurrentModels = Boolean(
            prismaClient?.levelAttempt &&
            prismaClient?.stageProgress &&
            prismaClient?.candidateProgress &&
            prismaClient?.jobUser
        );

        if (!hasCurrentModels) {
            logger.warn({ candidateId, jobDefinitionId, type }, 'Prisma client does not support attempt handling, skipping');
            return false;
        }

        const attemptRecord = await prismaClient.levelAttempt.findUnique({
            where: { id: attempt.id },
            include: {
                stageProgress: true
            }
        });

        if (!attemptRecord) {
            logger.warn({ attemptId: attempt.id, candidateId, type }, 'LevelAttempt not found for attempt handling');
            return false;
        }

        if (!attemptRecord.stageProgress) {
            logger.warn({ attemptId: attempt.id, candidateId, type }, 'StageProgress missing on LevelAttempt; skipping attempt handling');
            return false;
        }

        const stageProgressId = attemptRecord.stageProgressId;
        const maxAttempts =
            attemptRecord.metaData?.maxAttempts ||
            attempt.metaData?.maxAttempts ||
            3;

        const attemptCount = await prismaClient.levelAttempt.count({
            where: { stageProgressId }
        });

        logger.debug({
            type,
            candidateId,
            attemptId: attempt.id,
            attemptCount,
            maxAttempts
        }, `Attempt status for ${type} (flat schema)`);

        if (attemptCount < maxAttempts) {
            return false;
        }

        const completedAt = new Date();

        await prismaClient.$transaction(async (tx) => {
            await tx.levelAttempt.updateMany({
                where: { stageProgressId },
                data: {
                    status: 'FAILED',
                    completedAt
                }
            });

            await tx.stageProgress.update({
                where: { id: stageProgressId },
                data: {
                    status: 'FAILED',
                    completedAt
                }
            });
        });

        logger.warn({
            type,
            candidateId,
            attemptId: attempt.id,
            maxAttempts,
            attemptCount
        }, `All ${maxAttempts} ${type} attempts failed for candidate (flat schema)`);

        return true;
    } catch (handlingError) {
        logger.error({
            candidateId,
            jobDefinitionId,
            type,
            error: handlingError.message,
            stack: handlingError.stack
        }, 'Error handling failed attempts');
        return false;
    }
}

export async function advanceCandidateProgress(candidateId, fromStage, toStage, prismaClient = prisma) {
    try {
        const candidate = await prismaClient.candidate.update({
            where: { id: candidateId },
            data: {
                currentProgress: toStage,
                updatedAt: new Date()
            }
        });

        logger.info({
            candidateId,
            from: fromStage,
            to: toStage
        }, 'Advanced candidate progress');

        return candidate;
    } catch (error) {
        logger.error({
            candidateId,
            fromStage,
            toStage,
            error: error.message,
            stack: error.stack
        }, 'Failed to advance candidate');
        throw error;
    }
}

export default {
    checkAndHandleAllAttemptsFailed,
    advanceCandidateProgress
};
