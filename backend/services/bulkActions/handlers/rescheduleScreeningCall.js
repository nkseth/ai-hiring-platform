/**
 * Handler: RESCHEDULE_SCREENING_CALL
 * Reschedules a screening call for a candidate.
 * Mirrors the logic from PUT /api/candidates/screenings/:id/reschedule
 * but adapted for bulk action processing.
 */

import { addDelayedCallInitiationJob } from '../../../scripts/bullQueueService.js';
import { getLogger } from '../../logging/logger.js';
import { releaseOpenScreeningAnalysisSlot } from '../../scheduling/callInitiationService.js';
const logger = getLogger('bulkActions', 'rescheduleScreeningCall');

export async function handleRescheduleScreeningCall(candidate, config, bulkAction, context) {
    const { prisma } = context;
    const {
        scheduledDateTime,
        reason = 'Rescheduled via bulk action',
        urgencyLevel = 'medium',
    } = config;

    if (!scheduledDateTime) {
        throw new Error('scheduledDateTime is required for rescheduling');
    }

    const newScheduledAt = new Date(scheduledDateTime);
    if (isNaN(newScheduledAt.getTime())) {
        throw new Error(`Invalid scheduledDateTime: ${scheduledDateTime}`);
    }

    // Find the candidate's SCHEDULED or IN_PROGRESS or FAILED screening attempt
    const existingAttempt = await prisma.levelAttempt.findFirst({
        where: {
            status: { in: ['SCHEDULED', 'IN_PROGRESS', 'FAILED'] },
            stageProgress: {stageType: 'SCREENING', 
                    candidateProgress: { jobUserId: candidate.id },
                },
        },
        include: {
            stageProgress: {
                        include: {
                            candidateProgress: {
                                include: {
                                    jobUser: {
                                        include: {
                                            job: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
        },
        orderBy: { createdAt: 'desc' }, // Get the most recent one
    });

    if (!existingAttempt) {
        throw new Error(`Candidate ${candidate.id} has no reschedulable screening attempt (SCHEDULED, IN_PROGRESS, or FAILED)`);
    }

    const previousScheduledAt = existingAttempt.scheduledAt;

    // Cancel existing BullMQ job if it exists
    let oldQueueJobCancelled = false;
    try {
        const analysisEntry = await prisma.analysisQueue.findFirst({
            where: {
                attemptId: existingAttempt.id,
                type: 'SCREENING_ANALYSIS',
                status: 'PENDING',
            },
        });

        if (analysisEntry && analysisEntry.bullJobId) {
            const { cancelCallInitiationJob } = await import('../../../scripts/bullQueueService.js');
            const cancellationResult = await cancelCallInitiationJob(
                analysisEntry.bullJobId,
                prisma,
                `Rescheduled via bulk action: ${reason}`
            );
            oldQueueJobCancelled = cancellationResult.success;
        }
    } catch (queueError) {
        logger.error(`[BULK RESCHEDULE] Error cancelling old BullMQ job:`, queueError);
        // Continue even if old job removal fails
    }

    // Build rescheduling metadata
    const reschedulingInfo = {
        rescheduleReason: reason,
        urgencyLevel,
        rescheduledBy: bulkAction.createdBy,
        rescheduledAt: new Date().toISOString(),
        previousScheduledAt,
        newScheduledAt: scheduledDateTime,
        rescheduledViaBulkAction: bulkAction.id,
    };

    // Update the existing attempt with new schedule
    const updatedAttempt = await prisma.levelAttempt.update({
        where: { id: existingAttempt.id },
        data: {
            status: 'SCHEDULED',
            scheduledAt: newScheduledAt,
            rawData: {
                ...existingAttempt.rawData,
                reschedulingInfo,
                rescheduleHistory: [
                    ...(existingAttempt.rawData?.rescheduleHistory || []),
                    {
                        previousDateTime: previousScheduledAt,
                        newDateTime: scheduledDateTime,
                        reason,
                        rescheduledAt: new Date().toISOString(),
                        rescheduledBy: bulkAction.createdBy,
                        viaBulkAction: bulkAction.id,
                    },
                ],
            },
            updatedAt: new Date(),
        },
    });

    // Schedule a new BullMQ delayed job for the new time
    let newQueueJob = null;
    try {
        const candidateData = existingAttempt.stageProgress.candidateProgress.jobUser;
        const delayMs = Math.max(0, newScheduledAt.getTime() - Date.now());

        newQueueJob = await addDelayedCallInitiationJob(
            {
                attemptId: existingAttempt.id,
                candidateId: candidate.id,
                jobId: candidateData.jobId,
                organizationId: candidateData.job?.organizationId,
            },
            delayMs
        );

        await releaseOpenScreeningAnalysisSlot(
            prisma,
            candidate.id,
            'Replaced by a bulk-rescheduled screening call'
        );

        // Create AnalysisQueue entry for the rescheduled call
        await prisma.analysisQueue.create({
            data: {
                type: 'SCREENING_ANALYSIS',
                status: 'PENDING',
                priority: 2,
                bullJobId: newQueueJob.id,
                organizationId: candidateData.job?.organizationId,
                candidateId: candidate.id,
                jobId: candidateData.jobId,
                attemptId: existingAttempt.id,
                createdBy: candidateData.job?.organizationId,
                startedAt: null,
                completedAt: null,
            },
        });
    } catch (jobError) {
        logger.error(`[BULK RESCHEDULE] Failed to schedule new delayed call job:`, jobError);
        // Don't throw — the attempt is updated, just the auto-call won't work
    }

    // Create a rescheduling record for analytics
    try {
        await prisma.candidateRescheduling.create({
            data: {
                candidateId: candidate.id,
                jobId: bulkAction.jobId,
                organizationId: bulkAction.organizationId,
                previousDateTime: previousScheduledAt,
                newDateTime: newScheduledAt,
                reason,
                type: 'SCREENING',
                rescheduledBy: bulkAction.createdBy,
            },
        });
    } catch (reschedulingRecordError) {
        logger.warn('[BULK RESCHEDULE] Failed to create rescheduling record:', reschedulingRecordError);
    }

    return {
        attemptId: updatedAttempt.id,
        candidateId: candidate.id,
        previousScheduledAt,
        newScheduledAt: scheduledDateTime,
        status: 'SCHEDULED',
        reason,
        oldQueueJobCancelled,
        newQueueJobId: newQueueJob?.id || null,
    };
}
