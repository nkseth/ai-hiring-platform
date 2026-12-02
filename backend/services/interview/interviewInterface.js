/**
 * Interview Interface - Clean and Focused
 * Main workflow logic without error handling clutter
 */

/**
 * Interview Interface - Simple and Direct
 * Main workflow logic using common utilities - similar to screening and assessment structure
 */

import {
    deductCreditOncePerJob,
    isFinalAttempt,
    executeWithProgress,
    JOB_TYPES,
    handleErrorQuick,
    refundCredits
} from '../utils/common.js';
import { advanceCandidateProgress } from '../core/candidateProgressService.js';
import { recalculateAllScores, recalculateOverallCandidateScore } from '../core/scoreCalculationService.js';
import { generateAiResponseObject } from '../ai/aiService.js';
import CreditManagementService from '../billing/creditManagementService.js';
import { updateAttemptFeedback } from '../utils/feedbackMessages.js';

// Export schema for external use
export { AIEnhancedInterviewReport } from './interviewReportSchema.js';

/**
 * Main interview workflow - simplified and direct using common utilities
 */
export async function executeInterviewWorkflow(job, prisma) {
    const { levelAttemptId, candidateId, jobId } = job.data;
    
    // Track credit transaction for refund on failure
    let organizationId = null;
    let creditTransactionId = null;
    
    try {
        console.log(`[INTERVIEW] Starting analysis for levelAttemptId: ${levelAttemptId}`);
        
        // Step 1: Initialize and validate job details
        const jobDetails = await executeWithProgress(
            jobId, candidateId, 'INIT',
            async () => {
                const details = await prisma.jobs.findUnique({
                    where: { id: jobId, deletedAt: null }
                });
                
                if (!details) {
                    throw new Error('Job not found');
                }
                
                organizationId = details.organizationId;

                // Deduct a credit once per job (not once per BullMQ retry attempt)
                const creditResult = await deductCreditOncePerJob(
                    job,
                    details.organizationId,
                    JOB_TYPES.INTERVIEW,
                    jobId,
                    candidateId,
                    levelAttemptId,
                    prisma
                );
                creditTransactionId = creditResult.creditTransactionId;

                return details;
            },
            JOB_TYPES.INTERVIEW
        );

        // Step 2: Get and prepare interview data
        const interviewData = await executeWithProgress(
            jobId, candidateId, 'VALIDATION',
            async () => {
                const levelAttempt = await prisma.levelAttempt.findUnique({
                    where: { id: parseInt(levelAttemptId, 10) },
                    include: {
                        stageProgress: {
                                    include: {
                                        candidateProgress: {
                                            include: {
                                                jobUser: {
                                                    include: {
                                                        job: true
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                    }
                });
                
                if (!levelAttempt) {
                    throw new Error('Interview attempt not found');
                }
                
                const interviewData = { 
                    levelAttempt, 
                    webhookData: levelAttempt?.rawData || {},
                    transcriptId: levelAttempt?.rawData?.body?.data?.transcript?.id || levelAttempt?.rawData?.data?.transcript?.id
                };
                
                // Update attempt to processing
                await prisma.levelAttempt.update({
                    where: { id: parseInt(levelAttemptId, 10) },
                    data: { status: 'IN_PROGRESS', startedAt: new Date() }
                });

                // Update CandidateInterview status to IN_PROGRESS if it exists
                try {
                    const candidateInterview = await prisma.candidateInterview.findFirst({
                        where: { attemptId: parseInt(levelAttemptId, 10) }
                    });
                    
                    if (candidateInterview) {
                        await prisma.candidateInterview.update({
                            where: { id: candidateInterview.id },
                            data: { status: 'SCHEDULED' } // Keep as SCHEDULED during processing
                        });
                        console.log(`[INTERVIEW] CandidateInterview ${candidateInterview.id} status maintained as SCHEDULED during processing`);
                    }
                } catch (ciError) {
                    console.warn(`[INTERVIEW] Could not update CandidateInterview status:`, ciError.message);
                }
                
                return interviewData;
            },
            JOB_TYPES.INTERVIEW
        );

        // Step 3: Fetch and process transcript
        const transcriptData = await executeWithProgress(
            jobId, candidateId, 'PROCESSING',
            async () => {
                // Import transcript processing functions
                const { fetchTranscriptMetadata, downloadTranscriptData } = await import('./interviewHelpers.js');
                
                // Fetch transcript metadata
                const transcriptMetadata = await fetchTranscriptMetadata({ 
                    data: { transcript: { id: interviewData.transcriptId } } 
                });
                
                // Download transcript data
                const transcriptJsonData = await downloadTranscriptData(transcriptMetadata);

                // Persist so the UI doesn't depend on Recall's retention
                await prisma.levelAttempt.update({
                    where: { id: parseInt(levelAttemptId, 10) },
                    data: { rawData: { ...(interviewData.webhookData || {}), transcriptContent: transcriptJsonData } }
                });
                
                return transcriptJsonData;
            },
            JOB_TYPES.INTERVIEW
        );

        // Step 3.5: Pre-AI transcript validation
        // Validate transcript has sufficient content before sending to OpenAI (saves API cost)
        const { validateTranscriptContent } = await import('./interviewHelpers.js');
        const transcriptValidation = validateTranscriptContent(transcriptData);
        
        if (!transcriptValidation.isValid) {
            console.log(`[INTERVIEW] ⚠️ Pre-AI validation failed: ${transcriptValidation.reason}`);
            
            // Short-circuit: mark as insufficient without calling AI
            await prisma.levelAttempt.update({
                where: { id: parseInt(levelAttemptId, 10) },
                data: {
                    status: 'COMPLETED',
                    processedData: { 
                        preAiValidationFailed: true, 
                        reason: transcriptValidation.reason,
                        transcriptLength: transcriptValidation.length,
                        wordCount: transcriptValidation.wordCount
                    },
                    completedAt: new Date(),
                    attemptScore: 0,
                    summaryFeedback: `Insufficient interview data: ${transcriptValidation.reason}`
                }
            });
            
            // Update CandidateInterview — keep as COMPLETED (interview happened, just not enough data)
            try {
                const candidateInterview = await prisma.candidateInterview.findFirst({
                    where: { attemptId: parseInt(levelAttemptId, 10) }
                });
                if (candidateInterview) {
                    await prisma.candidateInterview.update({
                        where: { id: candidateInterview.id },
                        data: { 
                            status: 'COMPLETED',
                            metadata: {
                                ...(candidateInterview.metadata || {}),
                                dataSufficiency: 'insufficient',
                                needsReview: true,
                                preAiValidationFailed: true,
                                validationReason: transcriptValidation.reason,
                                completedAt: new Date().toISOString()
                            }
                        }
                    });
                }
            } catch (ciError) {
                console.warn(`[INTERVIEW] Could not update CandidateInterview status:`, ciError.message);
            }
            
            await updateAttemptFeedback(prisma, parseInt(levelAttemptId, 10), 'INTERVIEW', 'INSUFFICIENT_DATA', {
                reason: transcriptValidation.reason,
                nextSteps: 'The interview recording did not contain enough content for AI analysis. Please schedule a new interview.'
            });
            
            // Refund credit since we didn't actually perform AI analysis
            if (creditTransactionId && organizationId) {
                await refundCredits(
                    organizationId,
                    JOB_TYPES.INTERVIEW,
                    creditTransactionId,
                    `Pre-AI validation failed: ${transcriptValidation.reason}`,
                    jobId,
                    prisma
                );
                console.log(`[INTERVIEW] 💰 Credit refunded - transcript too short for AI analysis`);
            }
            
            return {
                success: true,
                analysisResult: null,
                dataSufficiency: 'insufficient',
                isInsufficientData: true,
                levelAdvanced: false,
                needsReview: true,
                preAiValidationFailed: true
            };
        }

        // Step 4: Perform AI analysis
        const analysisResult = await executeWithProgress(
            jobId, candidateId, 'AI_ANALYSIS',
            async () => {
                // Import AI analysis function
                const { performInterviewAIAnalysis } = await import('./interviewHelpers.js');
                
                // Perform AI analysis using the existing comprehensive function with job language and details support
                const aiResult = await performInterviewAIAnalysis(transcriptData, {
                    levelAttemptId: parseInt(levelAttemptId, 10),
                    candidateId,
                    jobId,
                    organizationId: jobDetails.organizationId
                }, jobDetails.jobLanguage, jobDetails);
                
                if (!aiResult || !aiResult.analysis) {
                    throw new Error('AI analysis returned null result');
                }
                
                return aiResult.analysis;
            },
            JOB_TYPES.INTERVIEW
        );

        // Step 5: Update results and complete processing
        const finalResult = await executeWithProgress(
            jobId, candidateId, 'UPDATING',
            async () => {
                // Extract score and data sufficiency from analysis result
                const overallScore = analysisResult?.['Overall Interview Score'] || 0;
                const attemptScore = Math.round(overallScore);
                const recommendation = analysisResult?.['Recommendation'] || 'hold_for_review';
                const dataSufficiency = analysisResult?.['Interview Data Sufficiency'] || 'sufficient';
                const dataSufficiencyReason = analysisResult?.['Data Sufficiency Reason'] || '';
                
                console.log(`[INTERVIEW] Analysis complete - Score: ${attemptScore}, Recommendation: ${recommendation}, Data Sufficiency: ${dataSufficiency}`);
                
                // Check if interview has insufficient data (not enough to assess)
                const isInsufficientData = dataSufficiency === 'insufficient' || recommendation === 'insufficient_data';
                
                if (isInsufficientData) {
                    console.log(`[INTERVIEW] ⚠️ Insufficient interview data detected - Reason: ${dataSufficiencyReason}`);
                }
                
                // Always mark attempt as COMPLETED (even for insufficient data)
                // Level advancement will be handled separately
                const attemptStatus = 'COMPLETED';
                
                // Update attempt with results AND score
                await prisma.levelAttempt.update({
                    where: { id: parseInt(levelAttemptId, 10) },
                    data: {
                        status: attemptStatus,
                        processedData: analysisResult,
                        completedAt: new Date(),
                        attemptScore: attemptScore,
                        summaryFeedback: isInsufficientData ? `Insufficient interview data: ${dataSufficiencyReason}` : undefined
                    }
                });

                // Update CandidateInterview status
                // Always COMPLETED — the interview happened. CANCELLED is reserved for user-initiated cancellations.
                // Insufficient data is tracked via attempt.summaryFeedback and processedData, not via CI status.
                try {
                    const candidateInterview = await prisma.candidateInterview.findFirst({
                        where: { attemptId: parseInt(levelAttemptId, 10) }
                    });
                    
                    if (candidateInterview) {
                        await prisma.candidateInterview.update({
                            where: { id: candidateInterview.id },
                            data: { 
                                status: 'COMPLETED',
                                metadata: {
                                    ...candidateInterview.metadata,
                                    dataSufficiency: dataSufficiency,
                                    needsReview: isInsufficientData || dataSufficiency === 'partial',
                                    analysisCompletedAt: new Date().toISOString()
                                }
                            }
                        });
                        console.log(`[INTERVIEW] CandidateInterview ${candidateInterview.id} status updated to COMPLETED (dataSufficiency: ${dataSufficiency})`);
                    }
                } catch (ciError) {
                    console.warn(`[INTERVIEW] Could not update CandidateInterview status:`, ciError.message);
                }

                // Add appropriate client-facing feedback
                if (isInsufficientData) {
                    await updateAttemptFeedback(prisma, parseInt(levelAttemptId, 10), 'INTERVIEW', 'INSUFFICIENT_DATA', {
                        reason: dataSufficiencyReason,
                        nextSteps: 'The interview did not contain enough information to make a proper assessment. Please schedule a complete interview with the candidate to cover their experience, skills, and qualifications in detail.'
                    });
                } else if (dataSufficiency === 'partial') {
                    await updateAttemptFeedback(prisma, parseInt(levelAttemptId, 10), 'INTERVIEW', 'SUCCESS', {
                        note: 'Interview completed but had limited discussion. Manual review recommended.',
                        nextSteps: 'The interview results will be reviewed. Consider a follow-up interview if additional assessment is needed.'
                    });
                } else {
                    await updateAttemptFeedback(prisma, parseInt(levelAttemptId, 10), 'INTERVIEW', 'SUCCESS', {
                        nextSteps: 'The interview results will be reviewed and follow-up will occur as needed.'
                    });
                }

                // Get level ID for proper level completion
                let levelId = null;
                try {
                    const levelAttempt = await prisma.levelAttempt.findUnique({
                        where: { id: parseInt(levelAttemptId, 10) },
                        include: {
                            stageProgress: {
                                select: { stageId: true }
                            }
                        }
                    });
                    levelId = levelAttempt?.stageProgress?.stageId;
                } catch (levelError) {
                    console.warn(`[INTERVIEW] Could not get levelId from levelAttempt:`, levelError.message);
                }

                // Handle candidate progression based on data sufficiency
                if (isInsufficientData) {
                    // Don't advance level or stage - leave them in current state
                    console.log(`[INTERVIEW] Not advancing candidate - insufficient interview data. Level remains IN_PROGRESS.`);
                    // Don't call advanceCandidateProgress - this keeps level and stage unchanged
                    // The level stays IN_PROGRESS, allowing for a retry
                } else {
                    // Normal progression for sufficient/partial data
                    await advanceCandidateProgress(prisma, candidateId, 'COMPLETED', {
                        levelId: levelId,
                        stageScore: attemptScore,
                        autoAdvance: true,
                        jobType: JOB_TYPES.INTERVIEW,
                        feedbackNotes: dataSufficiency === 'partial' ? 'Interview completed with limited discussion' : 'Interview analysis completed successfully'
                    });
                }

                // Recalculate scores only if not insufficient data
                if (!isInsufficientData) {
                    await recalculateAllScores(prisma, parseInt(levelAttemptId, 10), JOB_TYPES.INTERVIEW);
                    await recalculateOverallCandidateScore(prisma, candidateId);
                }
                
                return { 
                    success: true, // Always true - attempt completed successfully
                    analysisResult,
                    dataSufficiency,
                    isInsufficientData, // Flag for insufficient data
                    levelAdvanced: !isInsufficientData, // Did level advance?
                    needsReview: isInsufficientData || dataSufficiency === 'partial'
                };
            },
            JOB_TYPES.INTERVIEW
        );

        console.log(`[INTERVIEW] ✅ Completed successfully for levelAttemptId: ${levelAttemptId}`);
        return finalResult;

    } catch (error) {
        console.error(`[INTERVIEW] ❌ Error for levelAttemptId ${levelAttemptId}:`, error.message);
        
        // Categorize error for logging
        const { category, message } = handleErrorQuick(
            error, 
            JOB_TYPES.INTERVIEW, 
            'interview AI analysis'
        );
        
        console.error(`[INTERVIEW] Error category: ${category}, Message: ${message}`);

        // Refund credits only once BullMQ has exhausted all retries for this job.
        // The credit was deducted once (on the first attempt) - refunding on every
        // failed attempt (including ones that will retry) would let a later
        // successful retry run for free, since deduction isn't repeated per attempt.
        if (creditTransactionId && organizationId && isFinalAttempt(job)) {
            try {
                await refundCredits(
                    organizationId,
                    JOB_TYPES.INTERVIEW,
                    creditTransactionId,
                    `Interview processing failed: ${category}`,
                    jobId,
                    prisma
                );
                console.log(`[INTERVIEW] 💰 Credit refunded for failed processing (txn: ${creditTransactionId})`);
            } catch (refundError) {
                console.error(`[INTERVIEW] ⚠️ Credit refund failed:`, refundError.message);
                // Don't throw — refund failure shouldn't mask the original error
            }
        } else if (creditTransactionId && organizationId) {
            console.log(`[INTERVIEW] Attempt ${job.attemptsMade} failed but will retry - not refunding yet (txn: ${creditTransactionId})`);
        } else {
            console.warn(`[INTERVIEW] ⚠️ No credit transaction to refund (txnId: ${creditTransactionId}, orgId: ${organizationId})`);
        }

        // Update CandidateInterview — mark as CANCELLED only for actual processing failures
        // (this is a system failure, not a data quality issue)
        try {
            const candidateInterview = await prisma.candidateInterview.findFirst({
                where: { attemptId: parseInt(levelAttemptId, 10) }
            });
            
            if (candidateInterview) {
                await prisma.candidateInterview.update({
                    where: { id: candidateInterview.id },
                    data: { 
                        status: 'CANCELLED',
                        metadata: {
                            ...candidateInterview.metadata,
                            processingError: message,
                            errorCategory: category,
                            failedAt: new Date().toISOString(),
                            creditRefunded: !!creditTransactionId
                        }
                    }
                });
                console.log(`[INTERVIEW] CandidateInterview ${candidateInterview.id} status updated to CANCELLED due to processing failure`);
            }
        } catch (ciError) {
            console.warn(`[INTERVIEW] Could not update CandidateInterview status to CANCELLED:`, ciError.message);
        }

        // Add client-facing error feedback
        try {
            await updateAttemptFeedback(prisma, parseInt(levelAttemptId, 10), 'INTERVIEW', 'PROCESSING_ERROR');
        } catch (feedbackError) {
            console.error(`[INTERVIEW] Failed to update feedback: ${feedbackError.message}`);
        }
        
        throw error;
    }
}

/**
 * Interview Configuration
 */
export const InterviewConfig = {
    JOB_TYPE: JOB_TYPES.INTERVIEW,
    MIN_TRANSCRIPT_LENGTH: 100 // characters
};

export default {
    executeWorkflow: executeInterviewWorkflow,
    config: InterviewConfig,
    jobType: JOB_TYPES.INTERVIEW
};