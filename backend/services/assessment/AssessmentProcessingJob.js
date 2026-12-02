
/**
 * Assessment Processing Job - Simple Structure
 * Similar to ScreeningJob but for assessment processing
 */

import { publishJobUpdateToRedis } from '../utils/common.js';
import { executeAssessmentWorkflow } from './assessmentInterface.js';

export const AssessmentAnalysisQueue = async (job, prisma) => {
    const { attemptId, candidateId, jobId } = job.data;
    
    console.log(`[ASSESSMENT ANALYSIS QUEUE] Processing job for attemptId: ${attemptId}`);
    
    // Send initial status update
    await publishJobUpdateToRedis(jobId, {
        progressPercent: 0,
        eventType: "ASSESSMENT",
        status: "STARTED",
        message: "Assessment analysis started",
        candidateId,
        attemptNumber: job.attemptsMade + 1,
        maxAttempts: job.opts.attempts
    });

    // Execute the complete assessment workflow
    return await executeAssessmentWorkflow(job, prisma);
};


