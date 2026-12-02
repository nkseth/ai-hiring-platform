/**
 * Simplified Sourcing Interface - Clean and Direct
 * Main workflow logic using common utilities - similar to screening/assessment/interview structure
 */

import {
    deductCreditOncePerJob,
    isFinalAttempt,
    refundCredits,
    executeWithProgress,
    JOB_TYPES,
    handleErrorQuick,
    ErrorCategories,
    isUnrecoverableError,
    getUnrecoverableErrorMessage
} from '../utils/common.js';
import { UnrecoverableError } from 'bullmq';
import { advanceCandidateProgress } from '../core/candidateProgressService.js';
import { recalculateAllScores, recalculateOverallCandidateScore } from '../core/scoreCalculationService.js';
import { generateAiResponseObject } from '../ai/aiService.js';
import { updateAttemptFeedback } from '../utils/feedbackMessages.js';
import { getFileAccessUrl } from '../integration/uploadService.js';

// Simple function to extract file content using unstructured API

import { getSourcingPrompt } from './sourcingPrompt.js';
import { extractFileContent } from './fileExtraction.js';
import { applyComputedJobFitScore } from './computeJobFitScore.js';
import { applyDerivedCareerMetrics } from './deriveCareerMetrics.js';
import { markDirectSkillMatches } from './markSkillMatches.js';

// Export schema for external use
export { candidateSchema } from './sourcingReportSchemaOptimized.js';

/**
 * Main sourcing workflow - simplified and direct using common utilities
 */
export async function executeSourcingWorkflow(job, prisma) {
    const { attachmentId, candidateId, jobId, organizationId, queueId } = job.data;
    let levelAttempt = null; // Track attempt across the workflow
    let creditTransactionId = null; // Track credit transaction for potential refund
    
    // Mark queue entry as PROCESSING so it doesn't stay PENDING forever
    if (queueId) {
        try {
            await prisma.analysisQueue.update({
                where: { id: Number(queueId) },
                data: { status: 'PROCESSING' }
            });
        } catch (e) {
            console.warn('[SOURCING] Could not update analysisQueue to PROCESSING:', e.message);
        }
    }
    
    try {
        console.log(`[SOURCING] Starting resume processing for attachmentId: ${attachmentId}`);
        
        // Step 1: Initialize and validate job details, create attempt
        const jobDetails = await executeWithProgress(
            jobId, candidateId, 'INIT',
            async () => {
                const details = await prisma.jobs.findUnique({
                    where: { id: jobId, deletedAt: null },
                    select: {
                        id: true,
                        title: true,
                        description: true,
                        location: true,
                        skills: true,
                        type: true,
                        jobType: true,
                        jobCategory: true,
                        jobIndustry: true,
                        jobLanguage: true,
                        salaryMin: true,
                        salaryMax: true,
                        maxEducation: true,
                        criticalInstructions: true,
                        organizationId: true
                    }
                });
                
                if (!details) {
                    throw new Error('Job not found');
                }
                
                if (!details.description || details.description.trim() === '') {
                    console.warn(`[SOURCING] ⚠️ Job ${jobId} has no description — AI matching quality will be degraded`);
                }
                
                if (!details.skills || (Array.isArray(details.skills) && details.skills.length === 0)) {
                    console.warn(`[SOURCING] ⚠️ Job ${jobId} has no skills defined`);
                }

                // Resolve StageProgress for SOURCING (attempts hang on stage)
                let stageProgressId = null;
                
                try {
                    const candidateProgress = await prisma.candidateProgress.findUnique({
                        where: { jobUserId: candidateId }
                    });

                    if (candidateProgress && candidateProgress.currentStageId) {
                        const stageProgress = await prisma.stageProgress.findFirst({
                            where: {
                                candidateProgressId: candidateProgress.id,
                                stageId: candidateProgress.currentStageId
                            }
                        });

                        if (stageProgress) {
                            stageProgressId = stageProgress.id;
                            console.log(`[SOURCING] Found stage progress: ${stageProgressId}`);
                        }
                    }
                } catch (progressError) {
                    console.warn(`[SOURCING] Could not find stage progress:`, progressError.message);
                }

                if (!stageProgressId) {
                    console.warn(`[SOURCING] No stage progress found — skipping attempt creation`);
                }

                // Create level attempt for tracking - idempotent across BullMQ retries.
                try {
                    const existingQueueEntry = queueId
                        ? await prisma.analysisQueue.findUnique({
                            where: { id: Number(queueId) },
                            select: { attemptId: true }
                        })
                        : null;

                    if (existingQueueEntry?.attemptId) {
                        levelAttempt = await prisma.levelAttempt.update({
                            where: { id: existingQueueEntry.attemptId },
                            data: { status: 'IN_PROGRESS' }
                        });
                        console.log(`[SOURCING] Reusing level attempt ${levelAttempt.id} from a previous attempt (retry ${job.attemptsMade})`);
                    } else if (stageProgressId) {
                        levelAttempt = await prisma.levelAttempt.create({
                            data: {
                                stageProgressId: stageProgressId,
                                status: 'IN_PROGRESS',
                                startedAt: new Date(),
                                rawData: { attachmentId, jobId, candidateId },
                                queueId: queueId
                            }
                        });
                        if (queueId) {
                            await prisma.analysisQueue.update({
                                where: { id: Number(queueId) },
                                data: { attemptId: levelAttempt.id }
                            });
                        }
                        console.log(`[SOURCING] Created level attempt: ${levelAttempt.id} with stageProgressId: ${stageProgressId}`);
                    } else {
                        levelAttempt = null;
                    }
                } catch (attemptError) {
                    console.error(`[SOURCING] Failed to create/reuse level attempt:`, attemptError);
                    console.warn(`[SOURCING] Continuing without level attempt tracking`);
                    levelAttempt = null;
                }
                
                // Deduct a credit once per job (not once per BullMQ retry attempt).
                // levelAttempt is now stable across retries (reused above via queueId),
                // so the transaction id survives for a refund if the job ultimately fails.
                const creditResult = await deductCreditOncePerJob(
                    job,
                    organizationId,
                    JOB_TYPES.SOURCING,
                    jobId,
                    candidateId,
                    levelAttempt?.id,
                    prisma
                );
                creditTransactionId = creditResult.creditTransactionId;
                console.log(`[SOURCING] Credit transaction ID: ${creditTransactionId}`);
                
                return details;
            },
            JOB_TYPES.SOURCING
        );

        // Step 2: Get file content using unstructured API
        const fileData = await executeWithProgress(
            jobId, candidateId, 'PROCESSING',
            async () => {
                try {
                    // Get file URL with better error handling
                    const containerName = organizationId + "-bucket";
                    const attachment = await prisma.attachment.findUnique({
                        where: { id: attachmentId }
                    });
                    
                    if (!attachment?.attachmentName) {
                        throw new Error('Attachment name missing, cannot proceed');
                    }
                    
                    const fileUrl = await getFileAccessUrl(containerName, attachment.attachmentPath);
                    if (!fileUrl) {
                        throw new Error(`Resume file not found for attachment ID: ${attachmentId}`);
                    }
                    
                    console.log(`[SOURCING] Got file URL for attachment ${attachmentId}`);
                    
                    // Call unstructured API to extract text from file
                    const fileContent = await extractFileContent(fileUrl);
                    console.log(`[SOURCING] Extracted file content for attachment ${attachmentId}, length: ${fileContent?.length || 0} chars`);
                    if (!fileContent) {
                        throw new Error('Failed to extract content from resume file - empty response');
                    }
                    
                    return fileContent;
                } catch (fileError) {
                    console.error(`[SOURCING] File processing error:`, fileError);
                    throw new Error(`File processing failed: ${fileError.message}`);
                }
            },
            JOB_TYPES.SOURCING
        );
        console.log(`[SOURCING] Extracted file content length: ${fileData?.length || 0} chars`);
        // Step 3: Parse resume with AI
        const resumeData = await executeWithProgress(
            jobId, candidateId, 'AI_ANALYSIS',
            async () => {
                // S19 fix: Guard against excessively large text before sending to OpenAI
                const MAX_RESUME_TEXT_LENGTH = 80000; // ~80k chars ≈ ~20k tokens
                const truncatedContent = fileData.length > MAX_RESUME_TEXT_LENGTH
                    ? fileData.slice(0, MAX_RESUME_TEXT_LENGTH) + '\n\n[Content truncated due to length]'
                    : fileData;
                if (fileData.length > MAX_RESUME_TEXT_LENGTH) {
                    console.warn(`[SOURCING] Resume text truncated from ${fileData.length} to ${MAX_RESUME_TEXT_LENGTH} chars for attachment ${attachmentId}`);
                }

                // Parse resume with AI using extracted file content
                const result = await generateAiResponseObject({
                    schema: (await import('./sourcingReportSchemaOptimized.js')).candidateSchema,
                    system: getSourcingPrompt(jobDetails, jobDetails.jobLanguage),
                    content: `Resume content: ${truncatedContent}`
                });
                
                if (!result) {
                    throw new Error('Resume parsing failed');
                }

                // S15 fix: Check AI's own isValidResumeDocument determination first
                if (result.isValidResumeDocument === false) {
                    const errorMessage = 'Document validation failed: The AI determined this document is not a resume (e.g., invoice, letter, or unrelated document).';
                    console.error(`[SOURCING] INVALID_DOCUMENT (AI flag): ${errorMessage}`);
                    
                    if (levelAttempt) {
                        await prisma.levelAttempt.update({
                            where: { id: levelAttempt.id },
                            data: {
                                status: 'FAILED',
                                completedAt: new Date(),
                                rawData: { attachmentId, jobId, candidateId, error: errorMessage, errorType: 'INVALID_DOCUMENT' }
                            }
                        });
                        await updateAttemptFeedback(prisma, levelAttempt.id, JOB_TYPES.SOURCING, 'VALIDATION_ERROR', {
                            errorType: 'INVALID_DOCUMENT',
                            errorMessage: errorMessage
                        });
                    }
                    
                    // S10 fix: Refund credits for invalid document
                    if (creditTransactionId) {
                        try {
                            await refundCredits(organizationId, JOB_TYPES.SOURCING, creditTransactionId, 'Invalid document (not a resume)', jobId, prisma);
                            console.log(`[SOURCING] ✓ Credit refunded for invalid document`);
                        } catch (refundError) {
                            console.error(`[SOURCING] ❌ Credit refund error for invalid document:`, refundError.message);
                        }
                    }
                    
                    const { publishJobUpdateToRedis } = await import('../utils/common.js');
                    await publishJobUpdateToRedis(jobId, {
                        progressPercent: 100,
                        eventType: JOB_TYPES.SOURCING,
                        status: "FAILED",
                        message: errorMessage,
                        candidateId,
                        error: 'INVALID_DOCUMENT'
                    });
                    
                    throw new UnrecoverableError(errorMessage);
                }
                
                // Fallback: Validate if this is actually a resume document based on content
                const isValidResume = result.personal_info?.name || 
                                   result.experiences?.length > 0 || 
                                   result.skills?.length > 0 ||
                                   result.education?.length > 0;
                
                if (!isValidResume) {
                    const errorMessage = 'Document validation failed: This document does not appear to be a resume. No personal information, experience, skills, or education found.';
                    console.error(`[SOURCING] INVALID_DOCUMENT: ${errorMessage}`);
                    
                    // Update attempt feedback with specific error before throwing UnrecoverableError
                    if (levelAttempt) {
                        // S11 fix: Read current rawData from DB to avoid stale data
                        const currentAttempt = await prisma.levelAttempt.findUnique({
                            where: { id: levelAttempt.id },
                            select: { rawData: true }
                        });
                        await prisma.levelAttempt.update({
                            where: { id: levelAttempt.id },
                            data: {
                                status: 'FAILED',
                                completedAt: new Date(),
                                rawData: { ...(currentAttempt?.rawData || {}), error: errorMessage, errorType: 'INVALID_DOCUMENT' }
                            }
                        });
                        await updateAttemptFeedback(prisma, levelAttempt.id, JOB_TYPES.SOURCING, 'VALIDATION_ERROR', {
                            errorType: 'INVALID_DOCUMENT',
                            errorMessage: errorMessage
                        });
                    }

                    // S10 fix: Refund credits for invalid document (fallback path)
                    if (creditTransactionId) {
                        try {
                            await refundCredits(organizationId, JOB_TYPES.SOURCING, creditTransactionId, 'Invalid document (not a resume)', jobId, prisma);
                            console.log(`[SOURCING] ✓ Credit refunded for invalid document (fallback check)`);
                        } catch (refundError) {
                            console.error(`[SOURCING] ❌ Credit refund error:`, refundError.message);
                        }
                    }
                    
                    // Notify failure via Redis
                    const { publishJobUpdateToRedis } = await import('../utils/common.js');
                    await publishJobUpdateToRedis(jobId, {
                        progressPercent: 100,
                        eventType: JOB_TYPES.SOURCING,
                        status: "FAILED",
                        message: errorMessage,
                        candidateId,
                        error: 'INVALID_DOCUMENT'
                    });
                    
                    throw new UnrecoverableError(errorMessage);
                }

                // Job match score is the average of the component scores the model already produced.
                // Do not trust the model's overall/jobFitScore (it was often a hardcoded 35 mismatch cap).
                return markDirectSkillMatches(applyDerivedCareerMetrics(applyComputedJobFitScore(result), Date.now(), truncatedContent), jobDetails);
            },
            JOB_TYPES.SOURCING
        );

        // Step 4: Update candidate and complete processing
        const finalResult = await executeWithProgress(
            jobId, candidateId, 'UPDATING',
            async () => {
                // Prepare update data from parsed resume
                const updateData = {
                    // Map personal info to JobUser fields
                    name: resumeData.personal_info?.name || null,
                    firstName: resumeData.personal_info?.name?.split(' ')[0] || null,
                    lastName: resumeData.personal_info?.name?.split(' ').slice(1).join(' ') || null,
                    phone: resumeData.personal_info?.phone || null,
                    
                    // skills/education are String @db.Text columns — must be stored as JSON strings
                    skills: JSON.stringify(resumeData.skills || []),
                    education: JSON.stringify(resumeData.education || []),
                    
                    // Map experience data
                    // jobUser.experience is an Int column; the report keeps the one-decimal value
                    experience: Math.round(resumeData.career_summary?.total_work_experience_years || 0) || null,
                    currentCompany: resumeData.experiences?.[0]?.company || null,
                    currentPosition: resumeData.experiences?.[0]?.position || null,
                    
                    // Map AI scoring
                    jobFitScore: Math.round(resumeData.jobFitScore || resumeData.job_fit_scores?.overall_score || 0),
                    jobFitReason: resumeData.jobFitReason || "",
                    riskStatus: resumeData.riskStatus || 'UNKNOWN',

                    // Store complete parsed data in resume field
                    resume: JSON.stringify(resumeData),
                    
                    updatedAt: new Date()
                };

                // Validate email from resume
                if (!resumeData.personal_info?.email || resumeData.personal_info.email.trim() === '') {
                    const errorMessage = 'Email is required for candidate processing. No valid email address found in resume.';
                    console.error(`[SOURCING ERROR] ${ErrorCategories.MISSING_EMAIL_UNRECOVERABLE}: ${errorMessage}`);
                    
                    // Update attempt feedback with specific error before throwing UnrecoverableError
                    if (levelAttempt) {
                        // S11 fix: Read current rawData from DB to avoid stale data
                        const currentAttempt = await prisma.levelAttempt.findUnique({
                            where: { id: levelAttempt.id },
                            select: { rawData: true }
                        });
                        await prisma.levelAttempt.update({
                            where: { id: levelAttempt.id },
                            data: {
                                status: 'FAILED',
                                completedAt: new Date(),
                                rawData: { ...(currentAttempt?.rawData || {}), error: errorMessage, errorType: 'MISSING_EMAIL' }
                            }
                        });
                        await updateAttemptFeedback(prisma, levelAttempt.id, JOB_TYPES.SOURCING, 'VALIDATION_ERROR', {
                            errorType: 'MISSING_EMAIL',
                            errorMessage: errorMessage
                        });
                    }

                    // S10 fix: Refund credits when no email found in resume
                    if (creditTransactionId) {
                        try {
                            await refundCredits(organizationId, JOB_TYPES.SOURCING, creditTransactionId, 'No email in resume', jobId, prisma);
                            console.log(`[SOURCING] ✓ Credit refunded for missing email`);
                        } catch (refundError) {
                            console.error(`[SOURCING] ❌ Credit refund error for missing email:`, refundError.message);
                        }
                    }
                    
                    // Notify failure via Redis
                    const { publishJobUpdateToRedis } = await import('../utils/common.js');
                    await publishJobUpdateToRedis(jobId, {
                        progressPercent: 100,
                        eventType: JOB_TYPES.SOURCING,
                        status: "FAILED", 
                        message: errorMessage,
                        candidateId,
                        error: ErrorCategories.MISSING_EMAIL_UNRECOVERABLE
                    });
                    
                    throw new UnrecoverableError(errorMessage);
                }

                const resumeEmail = resumeData.personal_info.email.trim();

                // Check if email already exists for the same job (excluding current candidate)
                const existingCandidate = await prisma.jobUser.findFirst({
                    where: {
                        jobId: jobId,
                        email: { equals: resumeEmail, mode: 'insensitive' },
                        id: { not: candidateId }, // Exclude current candidate
                        deletedAt: null
                    }
                });

                if (existingCandidate) {
                    const errorMessage = `Duplicate candidate detected: Email '${resumeEmail}' already exists for another candidate (ID: ${existingCandidate.id}) in job ${jobId}`;
                    console.warn(`[SOURCING SKIP] ${ErrorCategories.DUPLICATE_CANDIDATE_UNRECOVERABLE}: ${errorMessage} - marking as SKIPPED`);
                    
                    // REFUND CREDITS for duplicate candidate - user should not pay for duplicates
                    if (creditTransactionId) {
                        console.log(`[SOURCING] 💰 Refunding credit for duplicate candidate, transaction ID: ${creditTransactionId}`);
                        try {
                            const refundResult = await refundCredits(
                                organizationId,
                                JOB_TYPES.SOURCING,
                                creditTransactionId,
                                `Duplicate email: ${resumeEmail}`,
                                jobId,
                                prisma
                            );
                            if (refundResult.success) {
                                console.log(`[SOURCING] ✓ Credit refunded successfully for duplicate candidate`);
                            } else {
                                console.warn(`[SOURCING] ⚠️ Credit refund failed: ${refundResult.message}`);
                            }
                        } catch (refundError) {
                            console.error(`[SOURCING] ❌ Credit refund error:`, refundError.message);
                            // Don't throw - refund failure shouldn't block the duplicate handling
                        }
                    }
                    
                    // Update attempt feedback with specific error before throwing UnrecoverableError
                    if (levelAttempt) {
                        // S11 fix: Read current rawData from DB to avoid stale data
                        const currentAttemptData = await prisma.levelAttempt.findUnique({
                            where: { id: levelAttempt.id },
                            select: { rawData: true }
                        });
                        await prisma.levelAttempt.update({
                            where: { id: levelAttempt.id },
                            data: {
                                status: 'FAILED',
                                completedAt: new Date(),
                                rawData: { ...(currentAttemptData?.rawData || {}), error: errorMessage, errorType: 'DUPLICATE_EMAIL' }
                            }
                        });
                        console.log(`[SOURCING] 🔴 Setting DUPLICATE_EMAIL feedback for attempt ${levelAttempt.id}`);
                        await updateAttemptFeedback(prisma, levelAttempt.id, JOB_TYPES.SOURCING, 'DUPLICATE_EMAIL', {
                            errorType: 'DUPLICATE_EMAIL',
                            errorMessage: errorMessage,
                            duplicateEmail: resumeEmail,
                            existingCandidateId: existingCandidate.id
                        });
                        console.log(`[SOURCING] ✓ Duplicate feedback set successfully for attempt ${levelAttempt.id}`);
                    }
                    
                    // Notify failure via Redis
                    const { publishJobUpdateToRedis } = await import('../utils/common.js');
                    await publishJobUpdateToRedis(jobId, {
                        progressPercent: 100,
                        eventType: JOB_TYPES.SOURCING,
                        status: "FAILED",
                        message: errorMessage, 
                        candidateId,
                        error: ErrorCategories.DUPLICATE_CANDIDATE_UNRECOVERABLE
                    });
                    
                    throw new UnrecoverableError(errorMessage);
                }

                // Email is valid and unique, proceed with update
                updateData.email = resumeEmail;

                // Update candidate (JobUser) with parsed resume data
                await prisma.jobUser.update({
                    where: { id: candidateId },
                    data: updateData
                });
               
                // Update the level attempt with results if it exists
                if (levelAttempt) {
                    await prisma.levelAttempt.update({
                        where: { id: levelAttempt.id },
                        data: {
                            status: 'COMPLETED',
                            completedAt: new Date(),
                            processedData: resumeData,
                            attemptScore: resumeData.jobFitScore || resumeData.job_fit_scores?.overall_score || 0
                        }
                    });

                    // Add client-facing feedback summary
                    await updateAttemptFeedback(prisma, levelAttempt.id, JOB_TYPES.SOURCING, 'SUCCESS', {
                        nextSteps: 'Resume has been processed and candidate profile updated.'
                    });

                    // Recalculate scores using the levelAttempt ID and job type
                    await recalculateAllScores(prisma, levelAttempt.id, JOB_TYPES.SOURCING);
                } else {
                    console.warn(`[SOURCING] No level attempt to update - skipping attempt-specific updates`);
                }

                // Get level ID for proper level completion
                let levelId = null;
                if (levelAttempt) {
                    try {
                        const stageProgress = await prisma.stageProgress.findUnique({
                            where: { id: levelAttempt.stageProgressId },
                            select: { stageId: true }
                        });
                        levelId = stageProgress?.stageId ?? null;
                    } catch (levelError) {
                        console.warn(`[SOURCING] Could not get stageId from stageProgress:`, levelError.message);
                    }
                }
                

                // Always advance candidate progress for completed resume processing.
                // autoAdvance: true — sourcing always advances to next stage regardless of DB setting.
                // fastify is not available in worker context; null is safe because ASSESSMENT
                // auto-progression uses makeCodexRequest with prisma fallback.
                await advanceCandidateProgress(prisma, candidateId, 'COMPLETED', {
                    levelId: levelId,
                    jobType: JOB_TYPES.SOURCING,
                    autoAdvance: true, // Sourcing always advances — explicitly set since default is now DB-driven
                    feedbackNotes: 'Resume processing completed successfully',
                    stageScore: resumeData.jobFitScore || 0
                }, null /* fastify not available in worker */);
                
                // Recalculate overall candidate score across all stages
                await recalculateOverallCandidateScore(prisma, candidateId);

                return { success: true, resumeData, levelAttempt };
            },
            JOB_TYPES.SOURCING
        );

        // Final step: Send completion notification
        await executeWithProgress(
            jobId, candidateId, 'COMPLETE',
            async () => {
                // Update analysisQueue to COMPLETED
                if (queueId) {
                    try {
                        await prisma.analysisQueue.update({
                            where: { id: Number(queueId) },
                            data: { status: 'COMPLETED', completedAt: new Date() }
                        });
                    } catch (e) {
                        console.warn('[SOURCING] Could not update analysisQueue to COMPLETED:', e.message);
                    }
                }

                // Send final success notification via SSE
                const { publishJobUpdateToRedis } = await import('../utils/common.js');
                await publishJobUpdateToRedis(jobId, {
                    progressPercent: 100,
                    eventType: "SOURCING",
                    status: "COMPLETED",
                    message: "Resume processing completed successfully",
                    candidateId
                });
                
                return { success: true };
            },
            JOB_TYPES.SOURCING
        );

        console.log(`[SOURCING] ✅ Completed successfully for attachmentId: ${attachmentId}`);
        return finalResult;

    } catch (error) {
        // Check if this is an UnrecoverableError (directly or wrapped by progressTracker)
        if (isUnrecoverableError(error)) {
            console.error(`[SOURCING] ❌ Unrecoverable error for attachmentId ${attachmentId}: ${error.message}`);
            console.log(`[SOURCING] Skipping feedback update - UnrecoverableError already has specific feedback set`);
            // Re-throw as proper UnrecoverableError so BullMQ doesn't retry
            throw new UnrecoverableError(getUnrecoverableErrorMessage(error));
        }
        
        console.error(`[SOURCING] ❌ Error for attachmentId ${attachmentId}:`, error.message);
        
        // Check if this is an unrecoverable error (legacy format)
        const isUnrecoverable = error.isUnrecoverable || error.message.includes('UNRECOVERABLE');
        const errorStatus = isUnrecoverable ? "UNRECOVERABLE_ERROR" : "ERROR";
        
        // Send error notification via SSE
        try {
            const { publishJobUpdateToRedis } = await import('../utils/common.js');
            await publishJobUpdateToRedis(jobId, {
                progressPercent: 0,
                eventType: "SOURCING",
                status: errorStatus,
                message: `Resume processing failed: ${error.message}`,
                candidateId,
                error: error.message,
                isUnrecoverable: isUnrecoverable
            });
        } catch (sseError) {
            console.error(`[SOURCING] Failed to send error SSE:`, sseError);
        }
        
        // Handle error with credit refund using common utility (but mark as unrecoverable if needed)
        if (isUnrecoverable) {
            // For unrecoverable errors, mark the error object so credit handling knows not to retry
            error.skipRetry = true;
            console.log(`[SOURCING] 🚫 Unrecoverable error detected - job will not be retried`);
        }

        // Refund the credit only once BullMQ has exhausted all retries for this job
        // (or this specific error is marked unrecoverable, so there won't be a retry).
        if (creditTransactionId && organizationId && (isUnrecoverable || isFinalAttempt(job))) {
            try {
                await refundCredits(organizationId, JOB_TYPES.SOURCING, creditTransactionId, `Resume processing failed: ${error.message}`, jobId, prisma);
                console.log(`[SOURCING] ✓ Credit refunded after final failure (txn: ${creditTransactionId})`);
            } catch (refundError) {
                console.error(`[SOURCING] ❌ Credit refund error:`, refundError.message);
            }
        }
        
        const { category, message } = handleErrorQuick(
            error, 
            JOB_TYPES.SOURCING, 
            'resume processing'
        );
        
        console.error(`[SOURCING] Error category: ${category}, Message: ${message}`);

        // Add client-facing error feedback with specific error categorization
        try {
            if (levelAttempt) {
                // Check if attempt already has FAILED status with specific error type (e.g., duplicate)
                const currentAttempt = await prisma.levelAttempt.findUnique({
                    where: { id: levelAttempt.id },
                    select: { status: true, rawData: true, summaryFeedback: true }
                });
                
                // If already marked as FAILED with specific error type, preserve that feedback
                if (currentAttempt?.status === 'FAILED' && currentAttempt?.rawData?.errorType) {
                    console.log(`[SOURCING] ⚠️  Attempt ${levelAttempt.id} already FAILED with error type: ${currentAttempt.rawData.errorType}`);
                    console.log(`[SOURCING] Preserving existing feedback: "${currentAttempt.summaryFeedback}"`);
                    // Don't overwrite - skip the feedback update
                } else {
                    // S11 fix: Use the rawData we already read from DB (currentAttempt.rawData) instead of stale in-memory levelAttempt.rawData
                    await prisma.levelAttempt.update({
                        where: { id: levelAttempt.id },
                        data: {
                            status: 'FAILED',
                            completedAt: new Date(),
                            rawData: { 
                                ...(currentAttempt?.rawData || {}), 
                                error: message,
                                errorCategory: category,
                                technicalError: error.message,
                                errorDetails: error.stack || error.toString()
                            }
                        }
                    });
                    
                    // Enhanced updateAttemptFeedback will automatically detect error type and provide appropriate message
                    await updateAttemptFeedback(prisma, levelAttempt.id, JOB_TYPES.SOURCING, 'PROCESSING_ERROR', {
                        errorMessage: message, // Use user-friendly message
                        errorCategory: category,
                        technicalError: error.message, // Keep technical details
                        errorDetails: error.stack || error.toString()
                    });
                }
            } else {
                // If no attempt exists, we can't create error feedback without valid level progress
                console.warn(`[SOURCING] No levelAttempt available for error feedback - skipping feedback creation`);
            }
        } catch (feedbackError) {
            console.error(`[SOURCING] Failed to update feedback: ${feedbackError.message}`);
        }
        
        throw error;
    }
}

/**
 * Sourcing Configuration
 */
export const SourcingConfig = {
    JOB_TYPE: JOB_TYPES.SOURCING,
    SUPPORTED_FILE_TYPES: ['.pdf', '.doc', '.docx', '.txt']
};

export default {
    executeWorkflow: executeSourcingWorkflow,
    config: SourcingConfig,
    jobType: JOB_TYPES.SOURCING
};