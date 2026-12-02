/**
 * Progress Tracking Module
 * 
 * Provides progress tracking and SSE update functionality for job processing.
 * Tracks execution of async operations with automatic error handling and progress reporting.
 */

import { getLogger, logTiming } from '../logging/logger.js';
import { publishJobUpdateToRedis } from './redisPublisher.js';
import { categorizeError, getUserFriendlyErrorMessage } from './errorHandler.js';


const logger = getLogger('progress-tracker', 'progressTracker');

/**
 * Generic Progress Stages
 * Standard progress stages that can be used by all job types
 */
export const PROGRESS_STAGES = {
    INIT: { percent: 5, message: "Initializing processing" },
    VALIDATION: { percent: 25, message: "Validating information" },
    FETCHING_DETAILS: { percent: 40, message: "Fetching assessment details" },
    PROCESSING: { percent: 50, message: "Processing data" },
    RESCHEDULING_CHECK: { percent: 60, message: "Checking for rescheduling requests" },
    AI_ANALYSIS: { percent: 70, message: "Performing AI analysis" },
    UPDATING: { percent: 75, message: "Updating records" },
    ERROR_HANDLING: { percent: 80, message: "Handling errors" },
    FINALIZING: { percent: 95, message: "Finalizing processing" },
    COMPLETE: { percent: 100, message: "Processing completed" }
};

/**
 * Execute an async operation with automatic progress tracking
 * 
 * Wraps an async operation with progress updates via SSE and error handling.
 * Automatically sends progress updates before and after the operation.
 * 
 * @param {string} jobId - The Bull queue job ID
 * @param {string} candidateId - The candidate ID being processed
 * @param {string} stage - Progress stage key from PROGRESS_STAGES
 * @param {Function} asyncFunction - The async function to execute
 * @param {string} stageName - The job type (SOURCING, ASSESSMENT, SCREENING, etc.)
 * @returns {Promise<any>} Result from the async function
 * 
 * @example
 * await executeWithProgress(jobId, candidateId, 'INIT', async () => {
 *   // Initialize processing
 *   return initData;
 * }, 'SOURCING');
 */
export async function executeWithProgress(jobId, candidateId, stage, asyncFunction, stageName = "PROCESSING") {
    const { percent, message } = PROGRESS_STAGES[stage];
    return await safeExecuteWithSSE(jobId, candidateId, percent, message, asyncFunction, stageName);
}

/**
 * Safe execution wrapper with SSE progress updates
 * 
 * Executes an operation with automatic progress tracking and error handling.
 * Sends progress updates via Redis for SSE streaming to clients.
 * Catches and categorizes errors, then re-throws with enhanced context.
 * 
 * @param {string} jobId - Job ID for tracking
 * @param {string} candidateId - Candidate ID
 * @param {number} progressPercent - Progress percentage (0-100)
 * @param {string} stepDescription - Human-readable step description
 * @param {Function} operation - Async operation to execute
 * @param {string} stage - Job stage/type (SOURCING, SCREENING, etc.)
 * @returns {Promise<any>} Result from the operation
 * 
 * @throws {Error} Enhanced error with category and step context
 * 
 * @example
 * const result = await safeExecuteWithSSE(
 *   jobId, 
 *   candidateId, 
 *   50, 
 *   'Processing resume', 
 *   async () => await processResume(data),
 *   'SOURCING'
 * );
 */
export async function safeExecuteWithSSE(jobId, candidateId, progressPercent, stepDescription, operation, stage) {
    try {
        // Send initial progress update
        await publishJobUpdateToRedis(jobId, {
            progressPercent,
            eventType: stage,
            status: "PROCESSING",
            message: stepDescription,
            candidateId
        });

        // Execute the operation
        const result = await operation();

        // Send completion update for this step
        await publishJobUpdateToRedis(jobId, {
            progressPercent,
            eventType: stage,
            status: "STEP_COMPLETED",
            message: `${stepDescription} - completed`,
            candidateId
        });

        return result;
    } catch (error) {
        logger.error({
            stage,
            stepDescription,
            jobId,
            candidateId,
            error: error.message,
            stack: error.stack
        }, `Error during ${stepDescription}`);
        
        const category = categorizeError(error, stage);
        const userMessage = getUserFriendlyErrorMessage(error, category, stage);
        
        // Send error update for this step
        await publishJobUpdateToRedis(jobId, {
            progressPercent,
            eventType: stage,
            status: "STEP_FAILED",
            message: `${stepDescription} - failed: ${userMessage}`,
            error: error.message,
            errorCategory: category,
            candidateId
        });
        
        // Re-throw with enhanced error information
        const enhancedError = new Error(`${stepDescription}: ${error.message}`);
        enhancedError.originalError = error;
        enhancedError.category = category;
        enhancedError.step = stepDescription;
        throw enhancedError;
    }
}

/**
 * Simple progress update helper
 * 
 * Sends a simple progress update without executing any operation.
 * Useful for updating progress between steps or providing status updates.
 * 
 * @param {string} jobId - Job ID
 * @param {string} candidateId - Candidate ID
 * @param {number} progressPercent - Progress percentage (0-100)
 * @param {string} message - Progress message
 * @param {string} stage - Job stage/type
 * 
 * @example
 * await updateSSEProgress(jobId, candidateId, 75, 'Saving results', 'SOURCING');
 */
export async function updateSSEProgress(jobId, candidateId, progressPercent, message, stage) {
    await publishJobUpdateToRedis(jobId, {
        progressPercent,
        eventType: stage,
        status: "PROCESSING",
        message,
        candidateId
    });
}

export default {
    PROGRESS_STAGES,
    executeWithProgress,
    safeExecuteWithSSE,
    updateSSEProgress
};
