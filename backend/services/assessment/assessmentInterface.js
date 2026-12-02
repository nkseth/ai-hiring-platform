/**
 * Assessment Interface - Simple Wrapper
 * Handles assessment completion from Codex webhook data
 * No AI analysis needed - scores come from Codex API
 */

import { UnrecoverableError } from 'bullmq';
import {
    executeWithProgress,
    JOB_TYPES,
    handleErrorQuick,
    deductCreditOncePerJob,
    isFinalAttempt,
    refundCredits
} from '../utils/common.js';
import { runCheckpointedStep, findAttemptIfCompleted } from '../utils/stepCheckpoint.js';
import { advanceCandidateProgress } from '../core/candidateProgressService.js';
import { recalculateAllScores, recalculateOverallCandidateScore } from '../core/scoreCalculationService.js';
import { updateAttemptFeedback } from '../utils/feedbackMessages.js';
import { makeCodexRequest } from '../../routers/codex/codex-request.js';

/**
 * Main assessment workflow - simple score extraction and progression
 * Note: Assessment scores come from Codex API, not AI analysis
 */
export async function executeAssessmentWorkflow(job, prisma) {
    const { attemptId, candidateId, jobId } = job.data;
    let organizationId = null;
    let creditTransactionId = null;

    try {
        console.log(`[ASSESSMENT] Starting processing for attemptId: ${attemptId}`);

        // If a prior attempt already finished the whole workflow (e.g. it died between
        // UPDATING and this final notification), don't redo any of it on retry.
        const alreadyCompleted = await findAttemptIfCompleted(prisma, attemptId);
        if (alreadyCompleted) {
            console.log(`[ASSESSMENT] Attempt ${attemptId} already COMPLETED — skipping re-run`);
            return await executeWithProgress(
                jobId, candidateId, 'COMPLETE',
                async () => ({ success: true, attemptScore: alreadyCompleted.attemptScore }),
                JOB_TYPES.ASSESSMENT
            );
        }

        // Step 1: Initialize and handle credit deduction
        const jobDetails = await executeWithProgress(
            jobId, candidateId, 'INIT',
            async () => {
                const details = await prisma.jobs.findUnique({
                    where: { id: jobId, deletedAt: null }
                });

                if (!details) {
                    throw new UnrecoverableError('Job not found');
                }

                organizationId = details.organizationId;

                // Deduct a credit once per job (not once per BullMQ retry attempt)
                const creditResult = await deductCreditOncePerJob(
                    job,
                    details.organizationId,
                    JOB_TYPES.ASSESSMENT,
                    jobId,
                    candidateId,
                    attemptId,
                    prisma
                );
                creditTransactionId = creditResult.creditTransactionId;

                return details;
            },
            JOB_TYPES.ASSESSMENT
        );
        
        // Step 2: Get assessment attempt with data from webhook
        const attemptData = await executeWithProgress(
            jobId, candidateId, 'VALIDATION',
            async () => {
                const attempt = await prisma.levelAttempt.findUnique({
                    where: { id: attemptId },
                    include: {
                        stageProgress: {
                            select: { stageId: true, id: true, stageType: true }
                        }
                    }
                });
                
                if (!attempt) {
                    throw new UnrecoverableError(`Assessment attempt ${attemptId} not found`);
                }

                if (!attempt.processedData && !attempt.rawData) {
                    throw new UnrecoverableError(`No assessment data found for attempt ${attemptId}`);
                }
                
                if (!attempt.stageProgress) {
                    console.warn(`[ASSESSMENT] ⚠️ LevelAttempt ${attemptId} has no linked StageProgress — stage will be advanced directly`);
                }

                // Update attempt to processing
                await prisma.levelAttempt.update({
                    where: { id: attemptId },
                    data: { status: 'IN_PROGRESS', startedAt: new Date() }
                });
                
                return {
                    attempt,
                    levelId: attempt.stageProgress?.stageId ?? null
                };
            },
            JOB_TYPES.ASSESSMENT
        );

        // Step 3: Fetch assessment details from Codex API
        const codexAssessmentData = await executeWithProgress(
            jobId, candidateId, 'FETCHING_DETAILS',
            () => runCheckpointedStep(prisma, attemptId, 'FETCHING_DETAILS', async () => {
                const rawData = attemptData.attempt.rawData || {};
                const codexAssessmentId = rawData.codexAssessmentId || rawData.assessmentId;
                const codexCandidateId = rawData.codexCandidateId || rawData.candidateId;

                if (!codexAssessmentId || !codexCandidateId) {
                    throw new UnrecoverableError(`Missing Codex IDs: assessmentId=${codexAssessmentId}, candidateId=${codexCandidateId}`);
                }

                console.log(`[ASSESSMENT] Fetching details from Codex: assessmentId=${codexAssessmentId}, candidateId=${codexCandidateId}`);

                // Call Codex API to get full assessment details
                const detailsEndpoint = `assessments/${codexAssessmentId}/${codexCandidateId}/details`;
                const assessmentDetails = await makeCodexRequest(
                    null, // fastify instance (not available in worker)
                    detailsEndpoint,
                    jobDetails.organizationId,
                    null, // userId
                    'GET',
                    null, // body
                    'json',
                    prisma // Use prisma as fallback for worker context
                );

                // makeCodexRequest returns { status: false, ... } on failure rather than
                // throwing — this used to be silently ignored, defaulting finalScore to
                // null and the candidate ending up scored 0 as if a real report existed.
                if (assessmentDetails?.status === false) {
                    if (assessmentDetails.statusCode === 404) {
                        throw new UnrecoverableError(`Codex report not found for assessmentId=${codexAssessmentId} candidateId=${codexCandidateId}`);
                    }
                    throw new Error(`Codex API request failed: ${assessmentDetails.error}`);
                }

                const finalScore = assessmentDetails?.data?.percentage || null;
                const reportUrl = assessmentDetails?.data?.report_url || null;

                console.log(`[ASSESSMENT] Fetched percentage: ${finalScore}, report URL: ${reportUrl}`);

                // Combine all data
                const allData = {
                    assessmentDetails: assessmentDetails?.data || assessmentDetails,
                    timestamp: new Date().toISOString(),
                    metadata: rawData.metadata || {},
                    downloadReportUrl: reportUrl,
                    finalScore,
                    codexAssessmentId,
                    codexCandidateId
                };

                return allData;
            }),
            JOB_TYPES.ASSESSMENT
        );

        // Step 4: Extract score from assessment data (from Codex API)
        const assessmentResults = await executeWithProgress(
            jobId, candidateId, 'PROCESSING',
            async () => {
                const attempt = attemptData.attempt;
                
                // Priority 1: Use percentage from Codex API call (percentage is out of 100, score is not)
                // Priority 2: Use percentage from processedData (if already processed)
                // Priority 3: Use percentage from rawData webhook
                // Priority 4: Use existing attemptScore
                const score = 
                    codexAssessmentData.finalScore ||
                    attempt.processedData?.finalScore || 
                    attempt.processedData?.percentage ||
                    attempt.rawData?.percentage || 
                    attempt.rawData?.finalScore ||
                    attempt.attemptScore ||
                    0;
                
                console.log(`[ASSESSMENT] Final score selected: ${score} from attempt ${attemptId}`);
                
                // Determine recommendation based on score
                let recommendation = 'needs_review';
                if (score >= 70) {
                    recommendation = 'proceed_to_next_stage';
                } else if (score < 40) {
                    recommendation = 'reject';
                }
                
                return {
                    overallScore: parseFloat(score) || 0,
                    recommendation: recommendation,
                    source: 'codex_api',
                    codexData: codexAssessmentData,
                    reportUrl: codexAssessmentData.downloadReportUrl
                };
            },
            JOB_TYPES.ASSESSMENT
        );


        // Step 5: Update attempt and handle progression
        const finalResult = await executeWithProgress(
            jobId, candidateId, 'UPDATING',
            async () => {
                const attemptScore = Math.round(assessmentResults.overallScore);
                
                // Prepare comprehensive processedData with Codex API response
                const processedData = {
                    ...assessmentResults.codexData,
                    finalScore: attemptScore,
                    recommendation: assessmentResults.recommendation,
                    reportUrl: assessmentResults.reportUrl,
                    processedAt: new Date().toISOString(),
                    source: 'codex_api'
                };
                
                // Only update if not already set to COMPLETED
                const currentAttempt = await prisma.levelAttempt.findUnique({
                    where: { id: attemptId },
                    select: { status: true, attemptScore: true }
                });
                
                if (currentAttempt.status !== 'COMPLETED') {
                    await prisma.levelAttempt.update({
                        where: { id: attemptId },
                        data: {
                            status: 'COMPLETED',
                            processedData: processedData,
                            completedAt: new Date(),
                            attemptScore: attemptScore
                        }
                    });
                }

                // Add client-facing feedback summary
                await updateAttemptFeedback(prisma, attemptId, 'ASSESSMENT', 'SUCCESS', {
                    score: attemptScore,
                    reportUrl: assessmentResults.reportUrl,
                    nextSteps: 'The assessment results will be reviewed and follow-up will occur as needed.'
                });

                // Recalculate stage scores FIRST — before advancement, so proper stageScore
                // is available in the DB for the auto-progression threshold check
                await recalculateAllScores(prisma, attemptId, JOB_TYPES.ASSESSMENT);

                // Handle candidate progression — autoAdvance is NOT passed, so it will be
                // resolved from the DB (jobSettings.autoStartProgress for the next stage).
                // stageScore is NOT passed — already set on stageProgress by recalculateAllScores above.
                // fastify is not available in worker context; passing null is safe because:
                //   - SCREENING auto-progression does not need fastify
                //   - INTERVIEW auto-progression uses DB-based OAuth accounts and calendar APIs
                //   - Email notifications in interview/screening have null-fastify fallbacks
                await advanceCandidateProgress(prisma, candidateId, 'COMPLETED', {
                    levelId: attemptData.levelId,
                    jobType: JOB_TYPES.ASSESSMENT
                }, null /* fastify not available in worker — downstream services use prisma fallback */);

                // Recalculate overall candidate score AFTER stage completion
                // (so the now-COMPLETED stage is included in the overall score)
                await recalculateOverallCandidateScore(prisma, candidateId);
                
                return { 
                    success: true, 
                    assessmentResults,
                    attemptScore
                };
            },
            JOB_TYPES.ASSESSMENT
        );

        // Step 6: Send final completion notification
        await executeWithProgress(
            jobId, candidateId, 'COMPLETE',
            async () => {
                console.log(`[ASSESSMENT] ✅ Completed successfully for attemptId: ${attemptId}`);
                return finalResult;
            },
            JOB_TYPES.ASSESSMENT
        );

        return finalResult;

    } catch (error) {
        console.error(`[ASSESSMENT] ❌ Error for attemptId ${attemptId}:`, error.message);

        // Refund the credit only once BullMQ has exhausted all retries for this job
        if (creditTransactionId && organizationId && isFinalAttempt(job)) {
            try {
                await refundCredits(organizationId, JOB_TYPES.ASSESSMENT, creditTransactionId, `Assessment failed: ${error.message}`, jobId, prisma);
                console.log(`[ASSESSMENT] ✓ Credit refunded after final failure for attemptId ${attemptId}`);
            } catch (refundError) {
                console.error(`[ASSESSMENT] ❌ Credit refund error:`, refundError.message);
            }
        }

        // Handle error with error utility
        const { category, message } = handleErrorQuick(
            error, 
            JOB_TYPES.ASSESSMENT, 
            'assessment processing'
        );
        
        console.error(`[ASSESSMENT] Error category: ${category}, Message: ${message}`);

        // Add client-facing error feedback
        try {
            await updateAttemptFeedback(prisma, attemptId, 'ASSESSMENT', 'PROCESSING_ERROR');
        } catch (feedbackError) {
            console.error(`[ASSESSMENT] Failed to update feedback: ${feedbackError.message}`);
        }
        
        throw error;
    }
}

export default {
    executeWorkflow: executeAssessmentWorkflow,
    jobType: JOB_TYPES.ASSESSMENT
};