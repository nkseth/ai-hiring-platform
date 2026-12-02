/**
 * Credit Management Module
 * 
 * Handles credit deductions, refunds, and failure management with credit refunds.
 * Provides automatic credit management for job processing failures.
 */

import { getLogger } from '../logging/logger.js';
import prisma from '../../lib/prisma.js';
import CreditManagementService from '../billing/creditManagementService.js';
import { publishJobUpdateToRedis } from './redisPublisher.js';
import { categorizeError, getUserFriendlyErrorMessage } from './errorHandler.js';

const logger = getLogger('credit-manager', 'creditManager');

/**
 * Job Type Display Names
 * Maps internal job types to user-friendly display names
 */
const JOB_TYPE_DISPLAY_NAMES = {
    SOURCING: 'Sourcing',
    ASSESSMENT: 'Assessment',
    SCREENING: 'Screening',
    INTERVIEW: 'Interview'
};

/**
 * Handle credit management for job processing
 * 
 * Deducts credits from organization based on job type. Tracks the transaction
 * for potential refunds if job fails. Updates job record with credit transaction details.
 * 
 * @param {string} organizationId - Organization ID to deduct credits from
 * @param {string} jobType - Type of job (SOURCING, ASSESSMENT, SCREENING, INTERVIEW)
 * @param {string} jobId - Job ID for tracking
 * @param {string} candidateId - Associated candidate ID
 * @param {object} prismaClient - Prisma client instance (for transaction support)
 * @returns {Promise<object>} Credit deduction result with transaction details
 * 
 * @throws {Error} If credit deduction fails (insufficient credits, etc.)
 * 
 * @example
 * const result = await handleCreditManagement(
 *   'org_123',
 *   'SOURCING',
 *   'job_456',
 *   'candidate_789',
 *   prisma
 * );
 * // Returns: { success: true, transaction: {...}, remainingCredits: 95 }
 */
export async function handleCreditManagement(organizationId, jobType, jobId, candidateId, prismaClient = prisma) {
    try {
        const displayName = JOB_TYPE_DISPLAY_NAMES[jobType] || jobType;
        const creditService = new CreditManagementService(prismaClient);
        const creditAmount = await creditService.getCreditsRequired(jobType);
        const result = await creditService.consumeCredits(
            organizationId,
            jobType,
            creditAmount,
            `${displayName} processing for candidate`,
            { jobId, candidateId, creditAmount }
        );
        
        logger.info({
            jobType,
            organizationId,
            jobId,
            candidateId,
            transactionId: result.transaction?.id,
            creditConsumed: result.creditConsumed,
            remainingCredits: result.remainingCredits
        }, `Credits consumed for ${jobType}`);
        
        return result;
    } catch (error) {
        logger.error({
            jobType,
            organizationId,
            jobId,
            candidateId,
            error: error.message,
            stack: error.stack
        }, `Error handling credits for ${jobType}`);
        throw error;
    }
}

/**
 * Refund credits for a failed or cancelled job
 * 
 * Refunds previously deducted credits back to the organization.
 * Requires the original credit transaction ID for tracking.
 * 
 * @param {string} organizationId - Organization ID to refund credits to
 * @param {string} jobType - Type of job that failed
 * @param {string} creditTransactionId - Original transaction ID to refund
 * @param {string} reason - Reason for refund (for audit trail)
 * @param {string} jobId - Job ID for reference
 * @param {object} prismaClient - Prisma client instance
 * @returns {Promise<object>} Refund result
 * 
 * @example
 * await refundCredits(
 *   'org_123',
 *   'SOURCING',
 *   'txn_abc',
 *   'Job processing failed',
 *   'job_456',
 *   prisma
 * );
 */
export async function refundCredits(organizationId, jobType, creditTransactionId, reason, jobId, prismaClient = prisma) {
    try {
        if (!creditTransactionId) {
            logger.warn({ jobId, jobType, organizationId }, 'No transaction ID for refund');
            return { success: false, message: "No credit transaction to refund" };
        }
        
        const displayName = JOB_TYPE_DISPLAY_NAMES[jobType] || jobType;
        const creditService = new CreditManagementService(prismaClient);
        const creditAmount = await creditService.getCreditsRequired(jobType);
        
        // Refund by decrementing consumedCredits
        const refundResult = await prismaClient.$transaction(async (tx) => {
            // Update consumed credits (decrement)
            const updatedRecord = await tx.organizationCredit.update({
                where: {
                    organizationId_serviceType: {
                        organizationId,
                        serviceType: jobType
                    }
                },
                data: {
                    consumedCredits: { decrement: creditAmount },
                    lastUpdated: new Date()
                }
            });
            
            // Log the refund transaction
            const transaction = await tx.creditTransaction.create({
                data: {
                    organizationId,
                    serviceType: jobType,
                    creditType: 'REFUND',
                    amount: creditAmount,
                    transactionType: 'ADDED',
                    description: `Refund: ${displayName} - ${reason}`,
                    metadata: JSON.stringify({ jobId, originalTransactionId: creditTransactionId, creditAmount }),
                    createdAt: new Date()
                }
            });
            
            const totalAvailable = Number(updatedRecord.subscriptionCredits) + Number(updatedRecord.boosterCredits);
            const remainingCredits = totalAvailable - Number(updatedRecord.consumedCredits);
            
            return {
                success: true,
                transaction,
                remainingCredits,
                creditRecord: updatedRecord
            };
        });
        
        logger.info({
            jobType,
            organizationId,
            jobId,
            reason,
            refundTransactionId: refundResult.transaction?.id,
            newBalance: refundResult.remainingCredits
        }, `Credits refunded for ${jobType}`);
        
        return refundResult;
    } catch (error) {
        logger.error({
            jobType,
            organizationId,
            jobId,
            reason,
            error: error.message
        }, `Error refunding credits for ${jobType}`);
        // Don't throw - refund failure shouldn't crash the main flow
        return { success: false, error: error.message };
    }
}

/**
 * Handle job failure with automatic credit refund
 * 
 * Comprehensive failure handler that:
 * 1. Categorizes the error
 * 2. Generates user-friendly error message
 * 3. Publishes failure notification via Redis/SSE
 * 4. Refunds credits if a credit transaction exists
 * 5. Updates job status to FAILED
 * 
 * @param {object} jobData - Job information
 * @param {string} jobData.jobId - Job ID
 * @param {string} jobData.jobType - Job type (SOURCING, ASSESSMENT, etc.)
 * @param {string} jobData.candidateId - Candidate ID
 * @param {string} jobData.organizationId - Organization ID
 * @param {string} jobData.creditTransactionId - Credit transaction ID to refund
 * @param {Error} error - The error that caused the failure
 * @param {object} prismaClient - Prisma client instance
 * @returns {Promise<void>}
 * 
 * @example
 * await handleJobFailureAndRefund({
 *   jobId: 'job_123',
 *   jobType: 'SOURCING',
 *   candidateId: 'cand_456',
 *   organizationId: 'org_789',
 *   creditTransactionId: 'txn_abc'
 * }, error, prisma);
 */
export async function handleJobFailureAndRefund(jobData, error, prismaClient = prisma) {
    const { jobId, jobType, candidateId, organizationId, creditTransactionId } = jobData;
    
    try {
        // Categorize error and get user-friendly message
        const errorCategory = categorizeError(error, jobType);
        const userFriendlyMessage = getUserFriendlyErrorMessage(error, errorCategory, jobType);
        
        logger.error({
            jobId,
            jobType,
            candidateId,
            errorCategory,
            error: error.message,
            stack: error.stack
        }, `${jobType} job failed`);
        
        // Publish failure notification
        await publishJobUpdateToRedis(jobId, {
            progressPercent: 0,
            candidateId,
            eventType: jobType,
            status: "FAILED",
            message: userFriendlyMessage,
            error: error.message,
            errorCategory
        });
        
        // Refund credits if transaction exists
        if (creditTransactionId && organizationId) {
            await refundCredits(
                organizationId,
                jobType,
                creditTransactionId,
                `Job failed: ${errorCategory}`,
                jobId,
                prismaClient
            );
        }
        
        // Update job status to FAILED
        const failureData = {
            status: 'FAILED',
            error: userFriendlyMessage,
            errorDetails: error.message,
            errorCategory,
            completedAt: new Date()
        };
        
        switch (jobType) {
            case 'SOURCING':
                await prismaClient.sourcingJob.update({
                    where: { id: jobId },
                    data: failureData
                });
                break;
            case 'ASSESSMENT':
                await prismaClient.assessmentJob.update({
                    where: { id: jobId },
                    data: failureData
                });
                break;
            case 'SCREENING':
                await prismaClient.screeningJob.update({
                    where: { id: jobId },
                    data: failureData
                });
                break;
            case 'INTERVIEW':
                await prismaClient.interviewJob.update({
                    where: { id: jobId },
                    data: failureData
                });
                break;
        }
        
        logger.info({ jobId, jobType, errorCategory }, 'Job marked as failed and credits refunded');
    } catch (handlingError) {
        logger.error({
            jobId,
            jobType,
            originalError: error.message,
            handlingError: handlingError.message,
            stack: handlingError.stack
        }, 'Error handling job failure');
        // Don't throw - we don't want failure handling to crash
    }
}

/**
 * Deduct a credit exactly once per logical job, even though BullMQ retries
 * the whole workflow function on transient failure (attempts: 3 on every
 * queue). Without this guard, a job that fails twice then succeeds on the
 * 3rd try deducts 3 credits for 1 unit of work.
 *
 * On the first attempt this deducts and persists the transaction id onto
 * the LevelAttempt's metaData (survives across retries, which each get a
 * fresh function call and fresh local variables). On retries it just reads
 * that id back so the caller can still refund it if the job ultimately
 * fails for good.
 *
 * @param {object} job - BullMQ job (uses job.attemptsMade)
 * @param {string} organizationId
 * @param {string} jobType - JOB_TYPES value
 * @param {string} jobId
 * @param {string} candidateId
 * @param {number} attemptId - LevelAttempt id to persist the transaction id onto
 * @param {object} prismaClient
 * @returns {Promise<{creditTransactionId: string|null}>}
 */
export async function deductCreditOncePerJob(job, organizationId, jobType, jobId, candidateId, attemptId, prismaClient = prisma) {
    if (job.attemptsMade > 0) {
        if (!attemptId) return { creditTransactionId: null };
        const attempt = await prismaClient.levelAttempt.findUnique({
            where: { id: attemptId },
            select: { metaData: true }
        });
        return { creditTransactionId: attempt?.metaData?.creditTransactionId || null };
    }

    const result = await handleCreditManagement(organizationId, jobType, jobId, candidateId, prismaClient);
    const creditTransactionId = result?.transaction?.id || null;

    if (creditTransactionId && attemptId) {
        const attempt = await prismaClient.levelAttempt.findUnique({
            where: { id: attemptId },
            select: { metaData: true }
        });
        await prismaClient.levelAttempt.update({
            where: { id: attemptId },
            data: { metaData: { ...(attempt?.metaData || {}), creditTransactionId } }
        });
    }

    return { creditTransactionId };
}

/**
 * Whether this is the last attempt BullMQ will make for this job
 * (attempts: 3 by default - see scripts/queue/queues.js).
 */
export function isFinalAttempt(job) {
    const maxAttempts = job?.opts?.attempts || 1;
    return job.attemptsMade >= maxAttempts - 1;
}

export default {
    handleCreditManagement,
    refundCredits,
    handleJobFailureAndRefund,
    deductCreditOncePerJob,
    isFinalAttempt
};
