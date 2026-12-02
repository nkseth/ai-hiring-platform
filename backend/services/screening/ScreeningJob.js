
import { publishJobUpdateToRedis, isFinalAttempt } from '../utils/common.js';
import { isUnrecoverableError } from '../utils/errorHandler.js';
import { executeScreeningWorkflow } from './screeningInterface.js';

export const ScreeningAnalysisQueue = async (job, prisma) => {
    const { attemptId, candidateId, jobId } = job.data;
    
    console.log(`[SCREENING ANALYSIS QUEUE] Processing job for attemptId: ${attemptId}`);
    
    // Send initial status update
    await publishJobUpdateToRedis(jobId, {
        progressPercent: 0,
        eventType: "SCREENING",
        status: "STARTED",
        message: "Screening analysis started",
        candidateId,
        attemptNumber: job.attemptsMade + 1,
        maxAttempts: job.opts.attempts
    });

    // Execute the complete screening workflow, then close the AnalysisQueue row the webhook
    // opened — otherwise it stays PENDING forever and blocks the candidate's open-analysis slot.
    try {
        const result = await executeScreeningWorkflow(job, prisma);
        await closeQueueRow(prisma, job.data.queueId, { status: 'COMPLETED' });
        return result;
    } catch (error) {
        if (isFinalAttempt(job) || isUnrecoverableError(error)) {
            await closeQueueRow(prisma, job.data.queueId, { status: 'FAILED', error: error.message });
        }
        throw error;
    }
};

async function closeQueueRow(prisma, queueId, data) {
    if (!queueId) return;
    await prisma.analysisQueue.updateMany({
        where: { id: Number(queueId), status: { in: ['PENDING', 'PROCESSING'] } },
        data: { ...data, completedAt: new Date() }
    }).catch((err) => console.error(`[SCREENING ANALYSIS QUEUE] Failed to close queue row ${queueId}:`, err.message));
}
