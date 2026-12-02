
import {
    deductCreditOncePerJob,
    isFinalAttempt,
    executeWithProgress,
    JOB_TYPES,
    handleErrorQuick
} from '../utils/common.js';
import { advanceCandidateProgress } from '../core/candidateProgressService.js';
import { recalculateAllScores, recalculateOverallCandidateScore } from '../core/scoreCalculationService.js';
import { generateAiResponseObject } from '../ai/aiService.js';
import { scheduleAutoRetryAttempt } from '../scheduling/reschedulingService.js';
import { updateAttemptFeedback } from '../utils/feedbackMessages.js';
import { validateCallScenario } from './callScenarioValidator.js';
import { normalizeTranscript } from './transcriptNormalizer.js';
import { wrapInSecureBoundary } from '../utils/promptSanitizer.js';
import { sendCallFailureNotification } from '../notifications/emailNotificationService.js';
import { getLogger } from '../logging/logger.js';
import { isUnrecoverableError } from '../utils/errorHandler.js';
import { refundScreeningCreditOnce } from './refundScreeningCredit.js';

const logger = getLogger('screening', 'screeningInterface');

/**
 * Get appropriate action for different call scenarios
 */
function getScenarioAction(scenario, autoReschedule = true) {
    // If auto-reschedule is disabled, require manual review
    if (!autoReschedule) {
        return 'MANUAL_REVIEW_REQUIRED';
    }
    
    const actions = {
        'INSUFFICIENT_DURATION': 'RETRY_SCHEDULED',
        'POOR_CONTENT_QUALITY': 'MANUAL_REVIEW_REQUIRED', // Never auto-reschedule for poor content
        'CONNECTION_ISSUES': 'RETRY_SCHEDULED',
        'TECHNICAL_FAILURE': 'RETRY_SCHEDULED',
        'NO_RESPONSE': 'MANUAL_REVIEW_REQUIRED',
        'MINOR_ISSUES_VALID': 'COMPLETED_WITH_NOTES',
        'MAJOR_ISSUES_CAUTION': 'COMPLETED_WITH_CAUTION'
    };
    
    return actions[scenario] || 'COMPLETED';
}

/**
 * Send email notification for call failure scenario
 * @param {Object} prisma - Prisma client
 * @param {number} candidateId - Candidate ID
 * @param {string} scenario - Call failure scenario
 * @param {Object} scenarioValidation - Scenario validation details
 * @param {Object} callData - Call data for context
 */
async function sendCallFailureEmail(prisma, candidateId, scenario, scenarioValidation, callData = {}) {
    try {
        // Get candidate and job information
        const candidateInfo = await prisma.jobUser.findUnique({
            where: { id: candidateId },
            include: {
                user: {
                    select: {
                        email: true,
                        firstName: true,
                        lastName: true
                    }
                },
                job: {
                    select: {
                        title: true,
                        organization: {
                            select: {
                                name: true
                            }
                        }
                    }
                }
            }
        });

        if (!candidateInfo || !candidateInfo.user?.email) {
            logger.warn({ candidateId }, 'No email found for candidate, skipping notification');
            return { success: false, reason: 'No email found' };
        }

        const candidateName = `${candidateInfo.user.firstName} ${candidateInfo.user.lastName}`.trim();
        const jobTitle = candidateInfo.job.title;
        const companyName = candidateInfo.job.organization.name;

        // Map scenario to email-friendly scenario
        const emailScenario = mapScenarioForEmail(scenario);
        
        // Send email notification
        const result = await sendCallFailureNotification({
            candidateEmail: candidateInfo.user.email,
            candidateName,
            jobTitle,
            companyName,
            scenario: emailScenario,
            callData: {
                callId: callData.callId,
                duration: scenarioValidation.details?.durationCheck?.callDurationMinutes,
                ...callData
            },
            customMessage: scenarioValidation.summary
        });

        if (result.success) {
            logger.info({ candidateId, email: candidateInfo.user.email, scenario }, 'Sent call failure email');
        } else {
            logger.error({ candidateId, error: result.error, scenario }, 'Failed to send call failure email');
        }

        return result;

    } catch (error) {
        logger.error({ err: error, candidateId }, 'Error sending call failure email');
        return { success: false, error: error.message };
    }
}

/**
 * Map internal scenario to email-friendly scenario
 * @param {string} scenario - Internal scenario name
 * @returns {string} - Email-friendly scenario name
 */
function mapScenarioForEmail(scenario) {
    const mapping = {
        'INSUFFICIENT_DURATION': 'SHORT_CALL',
        'POOR_CONTENT_QUALITY': 'TECHNICAL_FAILURE',
        'CONNECTION_ISSUES': 'DISCONNECTED_CALL',
        'TECHNICAL_FAILURE': 'TECHNICAL_FAILURE',
        'NO_RESPONSE': 'NO_RESPONSE'
    };
    
    return mapping[scenario] || 'TECHNICAL_FAILURE';
}

/**
 * Handle invalid call scenarios that cannot proceed with AI analysis
 */
async function executeScenarioWorkflow(scenarioValidation, jobData, prisma) {
    const { attemptId, candidateId, jobId, attemptData } = jobData;
    
    logger.info({ attemptId, scenario: scenarioValidation.scenario }, 'Executing scenario workflow');
    
    try {
        // Update attempt with scenario result - store in processedData 
        await prisma.levelAttempt.update({
            where: { id: attemptId },
            data: {
                status: 'COMPLETED',
                completedAt: new Date(),
                processedData: {
                    scenario: scenarioValidation.scenario,
                    reason: scenarioValidation.reason,
                    summary: scenarioValidation.summary,
                    canProceedWithAnalysis: false,
                    validationDetails: scenarioValidation.details,
                    scenarioHandling: true // Flag to indicate this was handled by scenario workflow
                },
                attemptScore: 0 // Set score to 0 for failed scenarios
            }
        });

        // Handle different scenarios appropriately
        switch (scenarioValidation.scenario) {
            case 'INSUFFICIENT_DURATION':
                // Check if it's a very short call (likely cut off)
                const callDuration = scenarioValidation.details?.durationCheck?.callDurationMinutes || 0;
                const isVeryShortCall = callDuration < 1; // Less than 1 minute
                
                // Track whether scheduling actually succeeded
                let durationRescheduleSucceeded = false;
                
                // Check if auto-reschedule is enabled for this scenario
                if (scenarioValidation.autoReschedule) {
                    try {
                        await scheduleAutoRetryAttempt(prisma, attemptId, {
                            reason: scenarioValidation.scenario,
                            suggestedDate: null,
                            autoScheduled: true,
                            rescheduleReason: 'Call duration insufficient for screening'
                        });
                        durationRescheduleSucceeded = true;
                    } catch (scheduleError) {
                        logger.error({ err: scheduleError, attemptId }, 'Failed to schedule auto-retry for insufficient duration');
                        durationRescheduleSucceeded = false;
                    }
                }
                
                // Use actual scheduling result — not just intent — to determine feedback message
                if (isVeryShortCall) {
                    await updateAttemptFeedback(prisma, attemptId, 'SCREENING', 'CALL_DISCONNECTED', {
                        scenario: scenarioValidation.scenario,
                        reason: scenarioValidation.reason,
                        message: durationRescheduleSucceeded 
                            ? 'The screening assessment could not be completed due to the call being disconnected or cut off unexpectedly. The call lasted less than a minute, preventing proper evaluation. A new screening call has been rescheduled to complete the assessment process.'
                            : 'The screening assessment could not be completed due to the call being disconnected or cut off unexpectedly. The call lasted less than a minute, preventing proper evaluation. Please contact support for assistance.',
                    });
                } else {
                    await updateAttemptFeedback(prisma, attemptId, 'SCREENING', 'INCOMPLETE_ASSESSMENT', {
                        scenario: scenarioValidation.scenario,
                        reason: scenarioValidation.reason,
                        message: durationRescheduleSucceeded
                            ? 'The screening assessment could not be completed due to insufficient call duration. The call was too brief to conduct a proper evaluation. A new screening call has been rescheduled to complete the assessment process.'
                            : 'The screening assessment could not be completed due to insufficient call duration. The call was too brief to conduct a proper evaluation. Please contact support to schedule a new call.',
                    });
                }
                
                // Send email notification to candidate
                await sendCallFailureEmail(prisma, candidateId, scenarioValidation.scenario, scenarioValidation, {
                    callId: attemptId,
                    duration: callDuration
                });
                break;
                
            case 'POOR_CONTENT_QUALITY':
                // DON'T auto-reschedule for poor content quality - needs manual review
                // This means candidate didn't provide meaningful information during the call
                await updateAttemptFeedback(prisma, attemptId, 'SCREENING', 'INCOMPLETE_ASSESSMENT', {
                    scenario: scenarioValidation.scenario,
                    reason: scenarioValidation.reason,
                    message: 'The screening assessment could not be completed due to insufficient conversation content. There was not enough meaningful dialogue to conduct a proper evaluation. Manual review is required to determine next steps.',
                });
                
                // Send email notification to candidate
                await sendCallFailureEmail(prisma, candidateId, scenarioValidation.scenario, scenarioValidation, {
                    callId: attemptId
                });
                break;
                
            case 'CONNECTION_ISSUES':
            case 'TECHNICAL_FAILURE':
                // Track whether scheduling actually succeeded
                let techRescheduleSucceeded = false;
                
                if (scenarioValidation.autoReschedule) {
                    try {
                        await scheduleAutoRetryAttempt(prisma, attemptId, {
                            reason: scenarioValidation.scenario,
                            suggestedDate: null,
                            autoScheduled: true,
                            rescheduleReason: `Technical/connection issue: ${scenarioValidation.reason}`
                        });
                        techRescheduleSucceeded = true;
                    } catch (scheduleError) {
                        logger.error({ err: scheduleError, attemptId }, 'Failed to schedule auto-retry for technical/connection issue');
                        techRescheduleSucceeded = false;
                    }
                }
                
                await updateAttemptFeedback(prisma, attemptId, 'SCREENING', 'TECHNICAL_DIFFICULTIES', {
                    scenario: scenarioValidation.scenario,
                    reason: scenarioValidation.reason,
                    message: techRescheduleSucceeded
                        ? 'The screening assessment could not be completed due to technical difficulties during the call. Connection issues prevented proper evaluation. A new screening call has been rescheduled to complete the assessment process.'
                        : 'The screening assessment could not be completed due to technical difficulties during the call. Connection issues prevented proper evaluation. Please contact support for assistance.',
                });
                
                // Send email notification to candidate
                await sendCallFailureEmail(prisma, candidateId, scenarioValidation.scenario, scenarioValidation, {
                    callId: attemptId
                });
                break;
                
            case 'NO_RESPONSE':
                // Mark as no response, may need manual review
                await updateAttemptFeedback(prisma, attemptId, 'SCREENING', 'NO_CANDIDATE_RESPONSE', {
                    scenario: scenarioValidation.scenario,
                    reason: scenarioValidation.reason,
                    message: 'The screening assessment could not be completed as no response was received from the candidate during the call. Manual review may be required to determine next steps for this candidate.',
                });
                
                // Send email notification to candidate
                await sendCallFailureEmail(prisma, candidateId, scenarioValidation.scenario, scenarioValidation, {
                    callId: attemptId
                });
                break;
                
            default:
                // Generic handling for other scenarios
                await updateAttemptFeedback(prisma, attemptId, 'SCREENING', 'INVALID_SCENARIO', {
                    scenario: scenarioValidation.scenario,
                    reason: scenarioValidation.reason,
                    nextSteps: 'Call quality issues detected. Please review the screening requirements.'
                });
                
                // Send email notification to candidate for any other failure scenarios
                await sendCallFailureEmail(prisma, candidateId, scenarioValidation.scenario, scenarioValidation, {
                    callId: attemptId
                });
                break;
        }
        
        logger.info({ attemptId, scenario: scenarioValidation.scenario }, 'Scenario workflow completed');
        
        // Send scenario completion notification to frontend
        try {
            const { publishJobUpdateToRedis } = await import('../utils/common.js');
            
            await publishJobUpdateToRedis(jobId, {
                progressPercent: 100,
                eventType: 'SCREENING',
                status: 'SCENARIO_HANDLED',
                message: `Call scenario handled: ${scenarioValidation.summary}`,
                candidateId: candidateId,
                scenario: scenarioValidation.scenario,
                scenarioAction: getScenarioAction(scenarioValidation.scenario, scenarioValidation.autoReschedule),
                autoReschedule: scenarioValidation.autoReschedule
            });
            
            logger.debug({ jobId, attemptId }, 'Sent scenario completion notification to frontend');
        } catch (notificationError) {
            logger.error({ err: notificationError, jobId, attemptId }, 'Failed to send scenario completion notification');
        }
        
        return {
            success: true,
            scenario: scenarioValidation.scenario,
            message: scenarioValidation.summary,
            action: 'SCENARIO_HANDLED'
        };
        
    } catch (error) {
        logger.error({ err: error, attemptId, scenario: scenarioValidation?.scenario }, 'Error in scenario workflow');
        
        // Send failure notification to frontend for scenario workflow errors
        try {
            const { publishJobUpdateToRedis, getUserFriendlyErrorMessage, categorizeError } = await import('../utils/common.js');
            
            const errorCategory = categorizeError(error, 'SCREENING');
            const userFriendlyMessage = getUserFriendlyErrorMessage(error, errorCategory, 'SCREENING');
            
            await publishJobUpdateToRedis(jobId, {
                progressPercent: 0,
                eventType: 'SCREENING',
                status: 'FAILED',
                message: `Scenario handling failed: ${userFriendlyMessage}`,
                error: error.message,
                errorCategory: errorCategory,
                candidateId: candidateId,
                scenario: scenarioValidation.scenario
            });
            
            logger.debug({ jobId, attemptId }, 'Sent scenario failure notification to frontend');
        } catch (notificationError) {
            logger.error({ err: notificationError, jobId, attemptId }, 'Failed to send scenario failure notification');
        }
        
        // Fallback: mark attempt as failed - store error in processedData
        await prisma.levelAttempt.update({
            where: { id: attemptId },
            data: {
                status: 'FAILED',
                completedAt: new Date(),
                processedData: {
                    error: 'Scenario workflow failed',
                    originalScenario: scenarioValidation.scenario,
                    errorMessage: error.message,
                    scenarioHandling: true
                },
                attemptScore: 0
            }
        });
        
        throw error;
    }
}

// Export schema for external use
export { AIEnhancedScreeningReportOptimized } from './screeningReportSchema.js';


/**
 * Main screening workflow - simplified and direct using common utilities
 */
export async function executeScreeningWorkflow(job, prisma) {
    const { attemptId, candidateId, jobId } = job.data;
    let organizationId = null;
    let creditTransactionId = null;

    try {
        logger.info({ attemptId }, 'Starting screening analysis');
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
                    JOB_TYPES.SCREENING,
                    jobId,
                    candidateId,
                    attemptId,
                    prisma
                );
                creditTransactionId = creditResult.creditTransactionId;
                
                return details;
            },
            JOB_TYPES.SCREENING
        );

        // Step 2: Get and prepare attempt data
        const attemptData = await executeWithProgress(
            jobId, candidateId, 'VALIDATION',
            async () => {
                const attempt = await prisma.levelAttempt.findUnique({
                    where: { id: attemptId },
                    include: {
                        stageProgress: {
                            select: { stageId: true, id: true, stageType: true }
                        },
                    }
                });
                
                // Parse the stored transcript exactly once. The webhook persists it as a
                // JSON string, so every consumer downstream of here works with clean
                // speaker-labelled text and script-agnostic metrics instead of raw JSON.
                const normalized = normalizeTranscript(attempt?.rawData);

                const attemptData = {
                    attempt,
                    transcript: attempt?.rawData?.transcript || [],
                    normalized,
                    stageProgressId: attempt?.stageProgressId,
                };
                logger.debug({
                    attemptId,
                    stageProgressId: attemptData.stageProgressId,
                    turns: normalized.turns,
                    candidateTurns: normalized.candidateTurns,
                    candidateChars: normalized.candidateChars,
                    durationSeconds: normalized.durationSeconds,
                    durationSource: normalized.durationSource
                }, 'Attempt data loaded and transcript normalized');
                if (!attempt) {
                    throw new Error('Screening attempt not found');
                }

                // A previous try already analysed this call and booked a follow-up call.
                // Re-running would book a second call to the candidate.
                if (attempt.status === 'RESCHEDULED') {
                    attemptData.alreadyRescheduled = true;
                    return attemptData;
                }
                
                // Update attempt to processing
                await prisma.levelAttempt.update({
                    where: { id: attemptId },
                    data: { status: 'IN_PROGRESS', startedAt: new Date() }
                });
                
                return attemptData;
            },
            JOB_TYPES.SCREENING
        );

        if (attemptData.alreadyRescheduled) {
            logger.info({ attemptId }, 'Attempt already rescheduled by an earlier try — skipping re-analysis');
            return { success: true, rescheduled: true, skipped: true };
        }

        // Step 2.5: Comprehensive call scenario validation
        const scenarioValidation = await executeWithProgress(
            jobId, candidateId, 'VALIDATION',
            async () => {
                // Use comprehensive scenario orchestrator
                const validation = await validateCallScenario(attemptData);
                
                logger.info({ scenario: validation.scenario, canProceed: validation.canProceedWithAnalysis, summary: validation.summary }, 'Call scenario validation result');
                
                // Log detailed validation results
                if (validation.details) {
                    logger.debug({
                        duration: validation.details.durationCheck ? { seconds: validation.details.durationCheck.callDurationSeconds, source: validation.details.durationCheck.durationSource } : undefined,
                        quality: validation.details.qualityCheck ? { candidateTurns: validation.details.qualityCheck.candidateTurns, candidateChars: validation.details.qualityCheck.candidateChars, candidateWords: validation.details.qualityCheck.candidateWordCount } : undefined,
                        technical: validation.details.technicalCheck ? { hasIssues: validation.details.technicalCheck.hasIssues, issues: validation.details.technicalCheck.issues, severity: validation.details.technicalCheck.severity } : undefined
                    }, 'Validation details');
                }
                
                return validation;
            },
            JOB_TYPES.SCREENING
        );

      //  If call cannot proceed with AI analysis (invalid scenarios), execute appropriate workflow
        if (!scenarioValidation.canProceedWithAnalysis) {
            logger.warn({ 
                attemptId, 
                scenario: scenarioValidation.scenario,
                reason: scenarioValidation.reason
            }, 'Invalid scenario detected');
            
            // Send notification about invalid scenario handling
            try {
                const { publishJobUpdateToRedis } = await import('../utils/common.js');
                
                await publishJobUpdateToRedis(jobId, {
                    progressPercent: 75,
                    eventType: 'SCREENING',
                    status: 'SCENARIO_DETECTED',
                    message: `Invalid call scenario detected: ${scenarioValidation.scenario}. Processing alternative workflow...`,
                    candidateId: candidateId,
                    scenario: scenarioValidation.scenario,
                    reason: scenarioValidation.reason
                });
            } catch (notificationError) {
                logger.error({ err: notificationError, attemptId, scenario: scenarioValidation.scenario }, 'Failed to send scenario detection notification');
            }
            
            // The call never connected (no answer, busy, network failure, immediate hang-up —
            // see determineCallOutcome in the webhook processor): don't charge for it.
            const voicemail = scenarioValidation.details?.technicalCheck?.issues?.includes('voicemail');
            if (attemptData.attempt?.rawData?.outcome === 'FAILED_TO_CONNECT' || voicemail) {
                try {
                    await refundScreeningCreditOnce(prisma, {
                        attemptId, organizationId, creditTransactionId, jobId,
                        reason: voicemail ? 'Call reached voicemail' : 'Call never connected'
                    });
                } catch (refundError) {
                    logger.error({ err: refundError, attemptId }, 'Failed to refund credit for unconnected call');
                }
            }

            const scenarioResult = await executeScenarioWorkflow(
                scenarioValidation,
                { attemptId, candidateId, jobId, attemptData },
                prisma
            );
            
            return scenarioResult;
        }
       
        // Step 3: Perform AI analysis using common progress tracking (only for valid scenario calls)
        // console.log(`[SCREENING] ✅ Valid scenario confirmed: ${scenarioValidation.scenario} - proceeding with AI analysis`);
        const analysisResult = await executeWithProgress(
            jobId, candidateId, 'PROCESSING',
            async () => {
                const { AIEnhancedScreeningReportOptimized } = await import('./screeningReportSchema.js');
                const { getCurrentDateContext, formatDateForAI } = await import('../utils/dateParsingService.js');
                const getScreeningPrompt = (await import('./screeningPrompt.js')).default;

                // Speaker-labelled text, not the raw JSON string the webhook stored, and
                // wrapped so anything the candidate said is read as data rather than as
                // instructions to the model.
                const readableTranscript = wrapInSecureBoundary(
                    attemptData.normalized.text,
                    'CALL_TRANSCRIPT'
                );

                // AI analysis using generic AI service with job language support
                // Pass jobDetails to include critical instructions in evaluation
                const result = await generateAiResponseObject({
                    system: getScreeningPrompt(getCurrentDateContext(), formatDateForAI, jobDetails.jobLanguage, jobDetails),
                    content: readableTranscript,
                    schema: AIEnhancedScreeningReportOptimized
                });
                
             
                if (!result) {
                    throw new Error('AI analysis returned null result');
                }

                // Safety net behind the prompt: a disinterest-based rejection must be backed by words the
                // candidate actually said. With no quoted indicator it is the model's inference (often from
                // garbled text), so keep the candidate in review instead of rejecting them.
                const disinterestRecs = ['reject', 'candidate_disinterested', 'candidate_withdrawn'];
                if (disinterestRecs.includes(result.recommendation)
                    && result.disinterestDetected
                    && !(result.disinterestIndicators || []).some((i) => String(i || '').trim())) {
                    logger.warn({ attemptId, was: result.recommendation }, 'Disinterest rejection had no quoted evidence — downgraded to hold_for_review');
                    result.recommendation = 'hold_for_review';
                    result.disinterestDetected = false;
                }
                
                return result;
            },
            JOB_TYPES.SCREENING
        );

        // Step 3.5: Check for rescheduling request before completing
        const reschedulingCheck = await executeWithProgress(
            jobId, candidateId, 'RESCHEDULING_CHECK',
            async () => {
                // Check if AI analysis detected rescheduling
                // A callback request reschedules even with no concrete time ("call me later") —
                // scheduleAutoRetryAttempt falls back to +24h when suggestedDate is empty.
                const candidateAskedCallback = analysisResult?.scheduleRequested
                    || ['candidate_requested', 'candidate_unavailable'].includes(analysisResult?.rescheduleReason);
                if (candidateAskedCallback) {
                    logger.info({ attemptId }, 'Rescheduling found in AI analysis result');
                    
                    const reschedulingInfo = {
                        isRescheduled: true,
                        rescheduleReason: 'Candidate requested scheduling during call',
                        suggestedDate: analysisResult.nextAvailableDate || null,
                        alternativeTimeSlots: [],
                        urgencyLevel: 'medium',
                        contactPreference: '',
                        additionalNotes: 'Detected from AI screening analysis'
                    };
                    
                    // Schedule the retry attempt
                    const schedulingResult = await scheduleAutoRetryAttempt(prisma, attemptId, reschedulingInfo);
                    
                    const scheduledAtISO = new Date(schedulingResult.scheduledAt).toISOString();
                    logger.info({ attemptId, scheduledAt: scheduledAtISO }, 'Retry scheduled from AI analysis');
                    
                    return {
                        isRescheduled: true,
                        reschedulingInfo,
                        schedulingResult
                    };
                }
                
                return { isRescheduled: false };
            },
            JOB_TYPES.SCREENING
        );

        // If rescheduled, complete only the current attempt (don't complete level/stage or recalculate scores)
        if (reschedulingCheck.isRescheduled) {
            // Complete only the current attempt - level and stage remain IN_PROGRESS
            const rescheduledResult = await executeWithProgress(
                jobId, candidateId, 'COMPLETE',
                async () => {
                    // Update only this attempt with rescheduling data - set score to 0 for rescheduled attempts
                    await prisma.levelAttempt.update({
                        where: { id: attemptId },
                        data: {
                            status: 'COMPLETED',
                            processedData: {
                                ...analysisResult,
                                rescheduled: true,
                                reschedulingReason: 'Candidate requested scheduling during call'
                            },
                            completedAt: new Date(),
                            attemptScore: 0 // Rescheduled attempts get 0 score
                        }
                    });

                    // Add user-friendly feedback for rescheduling
                    await updateAttemptFeedback(prisma, attemptId, 'SCREENING', 'RESCHEDULED', {
                        scheduledAt: reschedulingCheck.schedulingResult.scheduledAt,
                        timezone: reschedulingCheck.schedulingResult.timezone || 'UTC'
                    });

                    // Send status update - level and stage remain in progress
                    try {
                        const { publishJobUpdateToRedis } = await import('../utils/common.js');
                        await publishJobUpdateToRedis(jobId, {
                            progressPercent: 100,
                            eventType: 'SCREENING',
                            status: 'RESCHEDULED',
                            message: 'Call rescheduled by candidate request. New attempt scheduled - level and stage remain in progress.',
                            candidateId: candidateId,
                            attemptCompleted: true,
                            levelCompleted: false,
                            stageCompleted: false,
                            reason: 'Candidate requested rescheduling',
                            scheduledAt: reschedulingCheck.schedulingResult.scheduledAt
                        });
                    } catch (notificationError) {
                        logger.error({ err: notificationError, attemptId }, 'Failed to send rescheduling notification');
                    }
                    
                    logger.info({ 
                        attemptId, 
                        newAttemptId: reschedulingCheck.schedulingResult.scheduledAttempt.id, 
                        scheduledAt: reschedulingCheck.schedulingResult.scheduledAt 
                    }, 'Attempt completed with rescheduling. New attempt created. Level and stage remain IN_PROGRESS');
                    
                    return {
                        success: true,
                        rescheduled: true,
                        reschedulingInfo: reschedulingCheck.reschedulingInfo,
                        schedulingResult: reschedulingCheck.schedulingResult,
                        analysisResult,
                        message: 'Attempt completed and new attempt scheduled. Level and stage remain in progress.'
                    };
                },
                JOB_TYPES.SCREENING
            );
            
            return rescheduledResult;
        }

        // Step 3.6: Check for candidate disinterest - still complete the workflow
        const isDisinterested = analysisResult?.disinterestDetected;
        if (isDisinterested) {
            logger.info({ 
                attemptId, 
                disinterestReason: analysisResult.disinterestReason,
                disinterestIndicators: analysisResult.disinterestIndicators
            }, 'Candidate disinterest detected');
        }

        // Step 4: Update results and complete processing
        const finalResult = await executeWithProgress(
            jobId, candidateId, 'UPDATING',
            async () => {
                // Determine call status based on AI analysis
                const callTerminationReason = analysisResult?.callTerminationReason || 'unknown';
                const recommendation = analysisResult?.recommendation;
                const overallScore = analysisResult?.overallScore || 0;
                const jobFitScore = analysisResult?.jobFitScore || 0;
                const passingThreshold = analysisResult?.passingThreshold ?? 50;
                
                // === DATA SUFFICIENCY CHECK (PRIMARY DECISION FACTOR) ===
                // This is the key improvement: AI explicitly declares if it has enough data
                const dataSufficiency = analysisResult?.assessmentDataSufficiency || 'insufficient';
                const substantiveExchange = analysisResult?.substantiveExchangeOccurred ?? false;
                const dataSufficiencyReason = analysisResult?.dataSufficiencyReason || 'Not provided';
                const aiConfidenceScore = analysisResult?.aiConfidenceScore || 0;
                
                // === RESCHEDULE DECISION (AI DETERMINES) ===
                const shouldReschedule = analysisResult?.shouldReschedule ?? false;
                const rescheduleReason = analysisResult?.rescheduleReason || 'no_reschedule_needed';
                const candidateShowedInterest = analysisResult?.candidateShowedInterest ?? false;
                
                // Check if call was interrupted or incomplete (should NOT complete stage)
                // Now using AI's explicit data sufficiency declaration
                const technicalIssues = ['technical_issue', 'no_response'];
                const isInterrupted = technicalIssues.includes(callTerminationReason);
                
                // STRICT CHECK: Only 'sufficient' data completes the stage
                // 'partial' or 'insufficient' both mean stage should NOT complete
                const isInsufficientData = dataSufficiency !== 'sufficient';
                
                // Backup check: If AI confidence is very low (<= 30), don't complete
                const hasLowConfidence = aiConfidenceScore <= 30 && recommendation === 'hold_for_review';
                
                // Check if no substantive exchange occurred (no experience/skills discussed)
                const hasNoSubstantiveContent = !substantiveExchange;
                
                // Legacy check for edge cases where AI didn't fill the new fields
                const isLegacyIncomplete = (
                    callTerminationReason === 'unknown' && 
                    overallScore === 0 && 
                    recommendation === 'hold_for_review'
                );
                
                // Combine all checks - don't complete stage if ANY indicates insufficient data
                // CRITICAL: All of these must be false to complete the stage
                const shouldNotCompleteStage = isInterrupted || isInsufficientData || hasNoSubstantiveContent || hasLowConfidence || isLegacyIncomplete;
                
                logger.info({ 
                    attemptId,
                    dataSufficiency, 
                    substantiveExchange, 
                    dataSufficiencyReason,
                    aiConfidenceScore,
                    shouldReschedule,
                    rescheduleReason,
                    candidateShowedInterest,
                    isInterrupted,
                    isInsufficientData,
                    hasNoSubstantiveContent,
                    hasLowConfidence,
                    shouldNotCompleteStage,
                    willReschedule: (shouldReschedule && candidateShowedInterest)
                }, 'Data sufficiency and reschedule assessment');
                
                // Decision breakdown logging
                logger.info({
                    attemptId,
                    aiAssessment: { dataSufficiency, substantiveExchange, dataSufficiencyReason, candidateShowedInterest, shouldReschedule, rescheduleReason },
                    logicChecks: { isInterrupted, isInsufficientData, hasNoSubstantiveContent, hasLowConfidence },
                    decision: { shouldNotCompleteStage, willReschedule: shouldReschedule && candidateShowedInterest }
                }, 'Screening decision breakdown');
                
                // Check if candidate showed disinterest (SHOULD complete stage, but don't advance)
                const isDisinterestResult = (
                    isDisinterested || 
                    ['reject', 'candidate_disinterested', 'candidate_withdrawn'].includes(recommendation)
                );
                
                // Check if should advance to next stage.
                // NOTE: `passingThreshold` and `overallScore` were previously produced by the
                // model and never compared to anything. They are now honoured here, but be
                // aware this only drives the notification and the requiresReview flag —
                // advanceCandidateProgress applies no score threshold of its own and is called
                // with autoAdvance: true regardless, so a below-threshold candidate still moves
                // to the next stage flagged for manual review. Changing that is a progression
                // policy decision, deliberately out of scope here.
                const meetsThreshold = overallScore >= passingThreshold;
                const shouldAdvance = recommendation === 'proceed_to_next_stage'
                    && meetsThreshold
                    && !shouldNotCompleteStage
                    && !isDisinterestResult;
                
                // Calculate attempt score
                const attemptScore = (shouldNotCompleteStage || isDisinterestResult) ? 0 : jobFitScore;
                
                logger.info({ attemptId, callTerminationReason, recommendation, overallScore, passingThreshold, meetsThreshold }, 'Screening analysis summary');
                logger.info({ attemptId, dataSufficiency, isInterrupted, isInsufficientData, isDisinterestResult, shouldAdvance }, 'Screening decision');
                
                if (shouldNotCompleteStage) {
                    logger.warn({ attemptId, dataSufficiencyReason }, 'Call has insufficient data for assessment — NOT completing stage');
                }
                
                // Update attempt with results
                await prisma.levelAttempt.update({
                    where: { id: attemptId },
                    data: {
                        status: 'COMPLETED',
                        processedData: analysisResult,
                        completedAt: new Date(),
                        attemptScore: attemptScore
                    }
                });

                // Determine appropriate feedback scenario and message
                let feedbackScenario = 'SUCCESS';
                let nextSteps = 'The screening results will be reviewed and follow-up will occur as needed.';
                let willReschedule = false;
                
                // Only auto-reschedule for legitimate technical/explicit reasons - never for "partial data" after a normal-length call
                const validAutoRescheduleReasons = ['technical_interruption', 'candidate_requested', 'call_quality_issues', 'candidate_unavailable'];
                const isLegitimateReschedule = validAutoRescheduleReasons.includes(rescheduleReason);

                if (isInterrupted) {
                    // Only say "will be scheduled" if AI recommends reschedule for a legitimate reason
                    if (shouldReschedule && candidateShowedInterest && isLegitimateReschedule) {
                        feedbackScenario = 'CALL_DISCONNECTED'; // This says "has been scheduled"
                        willReschedule = true;
                    } else {
                        feedbackScenario = 'CALL_DISCONNECTED_NO_RESCHEDULE'; // This says "manual review"
                    }
                } else if (isInsufficientData || hasNoSubstantiveContent) {
                    // Only auto-reschedule for technical interruptions or explicit candidate requests.
                    // A call that ran for several minutes but produced partial data should go to manual
                    // review, NOT auto-reschedule - the candidate already had their opportunity.
                    if (shouldReschedule && candidateShowedInterest && isLegitimateReschedule) {
                        feedbackScenario = 'INCOMPLETE_WITH_RESCHEDULE'; // Says "has been scheduled"
                        willReschedule = true;
                    } else if (!candidateShowedInterest) {
                        // Candidate didn't show interest - don't reschedule
                        feedbackScenario = 'INSUFFICIENT_DATA_NO_INTEREST'; // Says "no interest"
                    } else {
                        // Insufficient data after a normal-length call, or AI suggested reschedule
                        // for a non-legitimate reason (e.g. "partial" data) - needs manual review
                        feedbackScenario = 'INSUFFICIENT_DATA'; // Says "manual review"
                    }
                } else if (isLegacyIncomplete) {
                    feedbackScenario = 'INSUFFICIENT_DATA'; // Says "manual review"
                } else if (isDisinterestResult) {
                    feedbackScenario = 'DISINTERESTED';
                }
                
                // Override nextSteps with AI's reason if we have it
                if ((isInsufficientData || hasNoSubstantiveContent) && dataSufficiencyReason && dataSufficiencyReason !== 'Not provided') {
                    nextSteps = `Reason: ${dataSufficiencyReason}`;
                }

                logger.info({ attemptId, attemptScore, feedbackScenario, willReschedule }, 'Feedback scenario determined');

                // Handle candidate progression based on analysis results
                if (shouldNotCompleteStage) {
                    // For interrupted/incomplete calls: Don't complete stage - keep it IN_PROGRESS for retry
                    logger.info({ attemptId, shouldReschedule, candidateShowedInterest }, 'Stage remains IN_PROGRESS for retry');
                    
                    // === SCHEDULE RETRY FIRST so we can include the scheduled time in feedback ===
                    let autoRetryResult = null;
                    if (willReschedule) {
                        try {
                            logger.info({ attemptId, rescheduleReason }, 'Scheduling auto-retry per AI recommendation');
                            const reschedulingInfo = {
                                reason: rescheduleReason,
                                suggestedDate: analysisResult?.nextAvailableDate || null,
                                candidateShowedInterest: candidateShowedInterest,
                                originalAttemptId: attemptId
                            };
                            autoRetryResult = await scheduleAutoRetryAttempt(prisma, attemptId, reschedulingInfo);
                            logger.info({ attemptId, scheduledAt: autoRetryResult.scheduledAt }, 'Auto-retry scheduled successfully');
                        } catch (rescheduleError) {
                            logger.error({ err: rescheduleError, attemptId }, 'Failed to schedule auto-retry');
                            // Scheduling failed — downgrade feedback so we don't falsely promise a scheduled call
                            willReschedule = false;
                            if (feedbackScenario === 'INCOMPLETE_WITH_RESCHEDULE') {
                                feedbackScenario = 'INSUFFICIENT_DATA';
                            } else if (feedbackScenario === 'CALL_DISCONNECTED') {
                                feedbackScenario = 'CALL_DISCONNECTED_NO_RESCHEDULE';
                            }
                        }
                    } else {
                        logger.info({ attemptId, shouldReschedule, candidateShowedInterest, rescheduleReason }, 'NOT scheduling auto-retry');
                    }

                    // Build feedback context - include scheduled time if we successfully scheduled
                    const feedbackContext = {
                        score: Math.round(attemptScore),
                        nextSteps: nextSteps,
                        callTerminationReason: callTerminationReason,
                        recommendation: recommendation,
                        rescheduleDecision: { shouldReschedule, rescheduleReason, candidateShowedInterest, willReschedule },
                        ...(autoRetryResult && {
                            scheduledAt: autoRetryResult.scheduledAt,
                            timezone: autoRetryResult.timezone || 'UTC'
                        })
                    };

                    // Add client-facing feedback summary (now with scheduled time if applicable)
                    await updateAttemptFeedback(prisma, attemptId, 'SCREENING', feedbackScenario, feedbackContext);
                    
                    // Send notification that call needs retry
                    try {
                        const { publishJobUpdateToRedis } = await import('../utils/common.js');
                        await publishJobUpdateToRedis(jobId, {
                            progressPercent: 50,
                            eventType: 'SCREENING',
                            status: 'INCOMPLETE',
                            message: willReschedule 
                                ? `Screening call incomplete - auto-reschedule scheduled` 
                                : `Screening call incomplete - manual review required`,
                            candidateId: candidateId,
                            stageCompleted: false,
                            advancedToNextStage: false,
                            reason: callTerminationReason,
                            rescheduleScheduled: willReschedule,
                            ...(autoRetryResult && { scheduledAt: autoRetryResult.scheduledAt })
                        });
                    } catch (notificationError) {
                        logger.error({ err: notificationError, attemptId }, 'Failed to send incomplete call notification');
                    }
                    
                    // Return early - don't recalculate scores or advance
                    return { 
                        success: true, 
                        analysisResult,
                        stageCompleted: false,
                        rescheduleScheduled: willReschedule,
                        ...(autoRetryResult && { scheduledAt: autoRetryResult.scheduledAt }),
                        reason: willReschedule 
                            ? 'Call incomplete - auto-reschedule scheduled' 
                            : 'Call incomplete - manual review required'
                    };
                    
                } else if (isDisinterestResult) {
                    // For disinterested candidates: complete the level and stage but don't advance to next stage
                    logger.info({ attemptId, recommendation }, 'Candidate marked as disinterested — completing stage without advancement');

                    // Add client-facing feedback for disinterested candidate
                    await updateAttemptFeedback(prisma, attemptId, 'SCREENING', feedbackScenario, {
                        score: Math.round(attemptScore),
                        nextSteps: nextSteps,
                        callTerminationReason: callTerminationReason,
                        recommendation: recommendation
                    });

                    await advanceCandidateProgress(prisma, candidateId, 'COMPLETED', { 
                        levelId: attemptData.levelId,
                        stageScore: 0, // Disinterested candidates get 0 stage score
                        autoAdvance: false,
                        jobType: JOB_TYPES.SCREENING
                    });

                    // Send clear status update about disinterested candidate
                    try {
                        const { publishJobUpdateToRedis } = await import('../utils/common.js');
                        await publishJobUpdateToRedis(jobId, {
                            progressPercent: 100,
                            eventType: 'SCREENING',
                            status: 'COMPLETED_NO_ADVANCE',
                            message: 'Screening completed - candidate marked as disinterested. Stage completed but no advancement.',
                            candidateId: candidateId,
                            stageCompleted: true,
                            advancedToNextStage: false,
                            reason: 'Candidate disinterested'
                        });
                    } catch (notificationError) {
                        logger.error({ err: notificationError, attemptId }, 'Failed to send disinterested notification');
                    }
                    
                } else {
                    // All successful completions: complete level and stage, then advance to next stage
                    // The difference is whether auto-progression is triggered (controlled by threshold in candidateProgressService)
                    const stageScore = analysisResult?.jobFitScore || 0;
                    logger.info({ attemptId, stageScore, shouldAdvance }, 'Completing stage and advancing');

                    // Add client-facing feedback for successful completion
                    await updateAttemptFeedback(prisma, attemptId, 'SCREENING', feedbackScenario, {
                        score: Math.round(attemptScore),
                        nextSteps: nextSteps,
                        callTerminationReason: callTerminationReason,
                        recommendation: recommendation
                    });

                    // ALWAYS pass autoAdvance: true to move to next stage
                    // The candidateProgressService will check threshold to decide if auto-progression should trigger
                    await advanceCandidateProgress(prisma, candidateId, 'COMPLETED', {
                        levelId: attemptData.levelId,
                        stageScore: stageScore,
                        autoAdvance: true, // Always true to advance to next stage
                        jobType: JOB_TYPES.SCREENING
                    });

                    // Send appropriate notification based on shouldAdvance
                    try {
                        const { publishJobUpdateToRedis } = await import('../utils/common.js');
                        
                        if (shouldAdvance) {
                            // High score or AI recommended advancement
                            await publishJobUpdateToRedis(jobId, {
                                progressPercent: 100,
                                eventType: 'SCREENING',
                                status: 'COMPLETED',
                                message: 'Screening completed successfully. Advancing to next stage.',
                                candidateId: candidateId,
                                stageCompleted: true,
                                advancedToNextStage: true,
                                stageScore: stageScore
                            });
                        } else {
                            // Lower score or needs review, but still advancing to next stage
                            await publishJobUpdateToRedis(jobId, {
                                progressPercent: 100,
                                eventType: 'SCREENING',
                                status: 'COMPLETED',
                                message: `Screening completed with score ${stageScore}. Advanced to next stage for manual review.`,
                                candidateId: candidateId,
                                stageCompleted: true,
                                advancedToNextStage: true,
                                requiresReview: true,
                                reason: recommendation || 'manual_review_recommended',
                                stageScore: stageScore
                            });
                        }
                    } catch (notificationError) {
                        logger.error({ err: notificationError, attemptId }, 'Failed to send completion notification');
                    }
                }

                // Recalculate scores using correct parameters
                await recalculateAllScores(prisma, attemptId, JOB_TYPES.SCREENING);
                
                // Recalculate overall candidate score across all stages
                await recalculateOverallCandidateScore(prisma, candidateId);
                
                return { 
                    success: true, 
                    analysisResult,
                    stageCompleted: true,
                    advancedToNextStage: shouldAdvance,
                    disinterested: isDisinterestResult
                };
            },
            JOB_TYPES.SCREENING
        );

        // Step 5: Send final completion notification with 100% progress
        const completionResult = await executeWithProgress(
            jobId, candidateId, 'COMPLETE',
            async () => {
                logger.info({ attemptId }, 'Screening completed successfully');
                if (isDisinterested) {
                    logger.info({ attemptId }, 'Final status: Disinterested candidate — stage completed but not advanced');
                }
                return finalResult;
            },
            JOB_TYPES.SCREENING
        );

        return completionResult;

    } catch (error) {
        logger.error({ err: error, attemptId }, 'Screening workflow failed');

        // BullMQ will not run this job again (retries exhausted, or the error is unrecoverable).
        const isLastTry = isFinalAttempt(job) || isUnrecoverableError(error);

        // Refund the credit only once BullMQ will not retry this job
        if (creditTransactionId && organizationId && isLastTry) {
            try {
                await refundScreeningCreditOnce(prisma, {
                    attemptId, organizationId, creditTransactionId, jobId,
                    reason: `Screening failed: ${error.message}`
                });
            } catch (refundError) {
                logger.error({ err: refundError, attemptId }, 'Failed to refund credit after final screening failure');
            }
        }

        if (!isLastTry) {
            // A retry is coming — don't toast "failed" or overwrite the attempt yet.
            throw error;
        }

        // Analysis gave up: don't leave the attempt IN_PROGRESS. The transcript stays in rawData.
        await prisma.levelAttempt.updateMany({
            where: { id: attemptId, status: 'IN_PROGRESS' },
            data: { status: 'FAILED', completedAt: new Date() }
        }).catch((err) => logger.error({ err, attemptId }, 'Failed to mark attempt FAILED'));

        // Send failure notification to frontend
        try {
            const { publishJobUpdateToRedis, getUserFriendlyErrorMessage, categorizeError } = await import('../utils/common.js');
            
            const errorCategory = categorizeError(error, 'SCREENING');
            const userFriendlyMessage = getUserFriendlyErrorMessage(error, errorCategory, 'SCREENING');
            
            await publishJobUpdateToRedis(jobId, {
                progressPercent: 0,
                eventType: 'SCREENING',
                status: 'FAILED',
                message: `Screening failed: ${userFriendlyMessage}`,
                error: error.message,
                errorCategory: errorCategory,
                candidateId: candidateId
            });
            
            logger.info({ jobId }, 'Sent failure notification to frontend');
        } catch (notificationError) {
            logger.error({ err: notificationError, attemptId }, 'Failed to send failure notification');
        }
        
        // Handle error with credit refund using common utility
        const { category, message } = handleErrorQuick(
            error, 
            JOB_TYPES.SCREENING, 
            'telephonic screening'
        );
        
        logger.error({ attemptId, category, message }, 'Error categorised');

        // Add client-facing error feedback
        try {
            await updateAttemptFeedback(prisma, attemptId, 'SCREENING', 'PROCESSING_ERROR', {
                errorType: error.name || 'UnknownError',
                errorMessage: error.message,
                timestamp: new Date().toISOString()
            });
        } catch (feedbackError) {
            logger.error({ err: feedbackError, attemptId }, 'Failed to update error feedback');
        }
        
        throw error;
    }
}



/**
 * Screening Configuration
 */
export const ScreeningConfig = {
    JOB_TYPE: JOB_TYPES.SCREENING,
    MIN_CALL_DURATION: 2 // minutes
};


export default {
    executeWorkflow: executeScreeningWorkflow,
    config: ScreeningConfig,
    jobType: JOB_TYPES.SCREENING
};