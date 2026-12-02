/**
 * Handler: CANCEL_SCREENING_CALL
 * Cancels a scheduled screening call for a candidate.
 * Mirrors the logic from PUT /api/candidates/scheduled-calls/:attemptId/cancel
 * but adapted for bulk action processing.
 */

import { updateLevelAttemptStatus } from '../../utils/attemptService.js';
import { getLogger } from '../../logging/logger.js';
const logger = getLogger('bulkActions', 'cancelScreeningCall');

export async function handleCancelScreeningCall(candidate, config, bulkAction, context) {
    const { prisma } = context;
    const { reason = 'Cancelled via bulk action' } = config;

    // Find the candidate's SCHEDULED screening attempt
    const scheduledAttempt = await prisma.levelAttempt.findFirst({
        where: {
            status: 'SCHEDULED',
            stageProgress: {stageType: 'SCREENING', 
                    candidateProgress: { jobUserId: candidate.id },
                },
        },
        include: {
            stageProgress: {
                        include: {
                            candidateProgress: true,
                        },
                    },
        },
    });

    if (!scheduledAttempt) {
        throw new Error(`Candidate ${candidate.id} has no SCHEDULED screening attempt`);
    }

    // Cancel the BullMQ delayed job if it exists (via AnalysisQueue)
    let queueJobCancelled = false;
    let bullJobId = null;

    try {
        const analysisEntry = await prisma.analysisQueue.findFirst({
            where: {
                attemptId: scheduledAttempt.id,
                type: 'SCREENING_ANALYSIS',
                status: 'PENDING',
            },
        });

        if (analysisEntry && analysisEntry.bullJobId) {
            bullJobId = analysisEntry.bullJobId;

            const { cancelCallInitiationJob } = await import('../../../scripts/bullQueueService.js');
            const cancellationResult = await cancelCallInitiationJob(
                bullJobId,
                prisma,
                reason
            );

            queueJobCancelled = cancellationResult.success;

            if (cancellationResult.success) {
            } else {
                logger.warn(`[BULK CANCEL] Failed to cancel BullMQ job: ${cancellationResult.error}`);
            }
        }
    } catch (queueError) {
        logger.error(`[BULK CANCEL] Error cancelling BullMQ job:`, queueError);
        // Continue even if queue job removal fails
    }

    // Update the attempt status to CANCELED
    await updateLevelAttemptStatus(prisma, scheduledAttempt.id, 'CANCELED', {
        reason,
        cancelledBy: bulkAction.createdBy,
        cancelledAt: new Date().toISOString(),
        cancelledViaBulkAction: bulkAction.id,
        queueJobCancelled,
    });

    // Update rescheduling record if exists
    try {
        const reschedulingRecord = await prisma.candidateRescheduling.findFirst({
            where: {
                scheduledAttemptId: scheduledAttempt.id,
                status: 'SCHEDULED',
            },
        });

        if (reschedulingRecord) {
            await prisma.candidateRescheduling.update({
                where: { id: reschedulingRecord.id },
                data: {
                    status: 'CANCELLED',
                    notes: `${reschedulingRecord.notes || ''}\nCancelled via bulk action: ${reason}`,
                },
            });
        }
    } catch (rescheduleError) {
        logger.error('[BULK CANCEL] Failed to update rescheduling record:', rescheduleError);
    }

    // Add client-facing feedback
    try {
        const { updateAttemptFeedback } = await import('../../utils/feedbackMessages.js');
        await updateAttemptFeedback(prisma, scheduledAttempt.id, 'SCREENING', 'CANCELLED', {
            message: `The scheduled screening call has been cancelled. ${reason ? `Reason: ${reason}` : ''}`,
        });
    } catch (feedbackError) {
        logger.error('[BULK CANCEL] Failed to update feedback:', feedbackError);
    }

    return {
        attemptId: scheduledAttempt.id,
        candidateId: candidate.id,
        status: 'CANCELED',
        reason,
        queueJobCancelled,
        bullJobId,
    };
}
