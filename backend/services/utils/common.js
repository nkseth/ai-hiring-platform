/**
 * Common Utilities - Barrel Export (Backward Compatibility Layer)
 * 
 * DEPRECATION NOTICE:
 * This file now serves as a barrel export for backward compatibility.
 * New code should import directly from the focused modules:
 * 
 * - errorHandler.js - Error categorization and user-friendly messaging
 * - redisPublisher.js - Redis pub/sub for SSE notifications
 * - progressTracker.js - Progress tracking and SSE updates
 * - creditManager.js - Credit management and refunds
 * - attemptHandler.js - Attempt tracking and auto-progression
 * 
 * MIGRATION GUIDE:
 * 
 * Old import:
 *   import { categorizeError, handleCreditManagement } from './utils/common.js';
 * 
 * New imports (recommended):
 *   import { categorizeError } from './utils/errorHandler.js';
 *   import { handleCreditManagement } from './utils/creditManager.js';
 * 
 * All existing imports from common.js will continue to work without changes.
 */

import { UnrecoverableError } from "bullmq";

// Re-export from focused modules
export {
    ErrorCategories,
    categorizeError,
    getUserFriendlyErrorMessage,
    createContextualErrorHandler,
    handleErrorQuick,
    isUnrecoverableError,
    getUnrecoverableErrorMessage
} from './errorHandler.js';

export {
    publishJobUpdateToRedis,
    getRedis
} from './redisPublisher.js';

export {
    PROGRESS_STAGES,
    executeWithProgress,
    safeExecuteWithSSE,
    updateSSEProgress
} from './progressTracker.js';

export {
    handleCreditManagement,
    refundCredits,
    handleJobFailureAndRefund,
    deductCreditOncePerJob,
    isFinalAttempt
} from './creditManager.js';

export {
    checkAndHandleAllAttemptsFailed,
    advanceCandidateProgress
} from './attemptHandler.js';

/**
 * Supported Job Types - matches the CORE_SERVICE_ENUM in billing constants
 * 
 * NOTE: Consider importing from /config/constants.js in new code
 */
export const JOB_TYPES = {
    SOURCING: 'SOURCING',
    ASSESSMENT: 'ASSESSMENT', 
    SCREENING: 'SCREENING',
    INTERVIEW: 'INTERVIEW',
    JOB_POSTING: 'JOB_POSTING',
    HIRING: 'HIRING',
    OFFER: 'OFFER',
    INTERVIEW_SCHEDULING: 'INTERVIEW_SCHEDULING',
    BACKGROUND_CHECK: 'BACKGROUND_CHECK',
    REFERENCE_CHECK: 'REFERENCE_CHECK',
    DOCUMENT_VERIFICATION: 'DOCUMENT_VERIFICATION',
    OFFER_MANAGEMENT: 'OFFER_MANAGEMENT'
};

// Re-export UnrecoverableError for convenience
export { UnrecoverableError };

/**
 * USAGE EXAMPLES:
 * 
 * ========================================
 * SOURCING JOB EXAMPLE:
 * ========================================
 * 
 * import { JOB_TYPES, handleCreditManagement, executeWithProgress } from './utils/common.js';
 * 
 * async function sourcingJobProcessor(job, prisma) {
 *   const { organizationId, candidateId, attachmentId } = job.data;
 *   const jobId = job.id;
 * 
 *   try {
 *     await handleCreditManagement(organizationId, JOB_TYPES.SOURCING, jobId, candidateId, prisma);
 *     await executeWithProgress(jobId, candidateId, 'PROCESSING', async () => {
 *       // Process resume
 *     }, JOB_TYPES.SOURCING);
 *   } catch (error) {
 *     await handleJobFailureAndRefund({ jobId, jobType: JOB_TYPES.SOURCING, candidateId, organizationId }, error, prisma);
 *     throw error;
 *   }
 * }
 * 
 * ========================================
 * ASSESSMENT JOB EXAMPLE:
 * ========================================
 * 
 * async function assessmentJobProcessor(job, prisma) {
 *   const { organizationId, candidateId } = job.data;
 *   const jobId = job.id;
 * 
 *   try {
 *     await handleCreditManagement(organizationId, JOB_TYPES.ASSESSMENT, jobId, candidateId, prisma);
 *     await executeWithProgress(jobId, candidateId, 'PROCESSING', async () => {
 *       // Process assessment
 *     }, JOB_TYPES.ASSESSMENT);
 *   } catch (error) {
 *     const { category, message } = handleErrorQuick(error, JOB_TYPES.ASSESSMENT);
 *     console.error(`Assessment error: ${message}`);
 *     throw error;
 *   }
 * }
 */
