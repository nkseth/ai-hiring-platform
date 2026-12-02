import { executeInterviewWorkflow } from './interviewInterface.js';
import { publishJobUpdateToRedis } from '../utils/common.js';

/**
 * Interview Transcript Processing Queue Job Handler
 * 
 * This job processes interview transcripts using the clean interface architecture.
 * All processing logic is handled by interviewInterface.js for maintainability.
 * 
 * @param {Object} job - The Bull job object with job data and methods
 * @param {Object} prisma - The Prisma client for database operations
 * @returns {Object} The processing result
 */
export const InterviewTranscriptProcessingQueue = async (job, prisma) => {
    const { levelAttemptId, candidateId, jobId } = job.data;
    
    try {
        // Send initial processing notification
        await publishJobUpdateToRedis(jobId, {
            progressPercent: 0,
            eventType: "INTERVIEW",
            status: "STARTED",
            message: "Interview AI analysis started",
            candidateId,
            levelAttemptId,
            attemptNumber: job.attemptsMade + 1,
            maxAttempts: job.opts.attempts
        });

        // Execute interview workflow using clean interface
        const result = await executeInterviewWorkflow(job, prisma);

        // Send success notification
        await job.updateProgress(100);
        await publishJobUpdateToRedis(jobId, {
            progressPercent: 100,
            eventType: "INTERVIEW",
            status: "COMPLETED",
            message: "Interview transcript processing completed successfully",
            candidateId,
            levelAttemptId
        });

        console.log(`[INTERVIEW] ✅ Completed successfully for levelAttemptId: ${levelAttemptId}`);
        return {
            success: true,
            levelAttemptId,
            analysisResult: result.analysisResult
        };

    } catch (error) {
        console.error(`[INTERVIEW] ❌ Error for levelAttemptId ${levelAttemptId}:`, error.message);
        
        // Send error notification
        await publishJobUpdateToRedis(jobId, {
            progressPercent: 0,
            eventType: "INTERVIEW",
            status: "FAILED",
            message: `Interview processing failed: ${error.message}`,
            error: error.message,
            candidateId,
            levelAttemptId,
            attemptNumber: job.attemptsMade + 1,
            maxAttempts: job.opts.attempts
        });
        
        // Re-throw error to let Bull handle retries and final failure
        throw error;
    }
};

