import { publishJobUpdateToRedis } from '../utils/common.js';
import { executeSourcingWorkflow } from './sourcingInterface.js';

export const ResumeAnalysisQueue = async (job, prisma) => {
    const { candidateId, jobId } = job.data;

    // Send initial status update
    await publishJobUpdateToRedis(jobId, {
        progressPercent: 0,
        eventType: "SOURCING",
        status: "STARTED",
        message: "Resume processing started",
        candidateId,
        attemptNumber: job.attemptsMade + 1,
        maxAttempts: job.opts.attempts
    });

    // UnrecoverableError detection/re-throw already happens one layer up in
    // scripts/queue/workerManager.js's resume worker — no need to duplicate it here.
    return await executeSourcingWorkflow(job, prisma);
};
