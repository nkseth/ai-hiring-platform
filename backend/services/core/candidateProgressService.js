// Generic Candidate Progress Management Service (flat hiring flow — no levels)
// Universal progress management for: SOURCING, ASSESSMENT, SCREENING, INTERVIEW, etc.

import { LevelCreditConsumptionService } from '../billing/levelCreditConsumptionService.js';
import { cancelScheduledAttemptsForStage } from '../scheduling/cancelScheduledAttempts.js';

export const JOB_TYPES = {
    SOURCING: 'SOURCING',
    ASSESSMENT: 'ASSESSMENT',
    SCREENING: 'SCREENING',
    INTERVIEW: 'INTERVIEW',
    ONBOARDING: 'ONBOARDING',
    BACKGROUND_CHECK: 'BACKGROUND_CHECK'
};

const candidateProgressGraphInclude = {
    hiringFlow: {
        include: {
            hiringFlowStages: {
                orderBy: { stageOrder: 'asc' }
            }
        }
    },
    currentStage: true,
    stageProgressItems: {
        include: {
            attempts: {
                orderBy: { startedAt: 'desc' }
            },
            stage: true
        }
    }
};

/**
 * Initialize complete candidate progress tracking for any job type.
 * Creates StageProgress rows only (options live on hiringFlowStages).
 */
export async function initializeCandidateProgress(prisma, jobUserId, hiringFlowId, jobType = JOB_TYPES.SOURCING) {
    try {
        console.log(`[CANDIDATE PROGRESS INIT] Initializing progress for ${jobType} job type`);

        const existing = await prisma.candidateProgress.findUnique({
            where: { jobUserId },
            include: candidateProgressGraphInclude
        });
        if (existing) {
            return existing;
        }

        const hiringFlow = await prisma.orgHiringFlow.findFirst({
            where: { id: hiringFlowId },
            include: {
                hiringFlowStages: {
                    orderBy: { stageOrder: 'asc' }
                }
            }
        });

        if (!hiringFlow || hiringFlow.hiringFlowStages.length === 0) {
            console.error(`No hiring flow or stages found for ${jobType}`);
            throw new Error(`No hiring flow or stages found for ${jobType}`);
        }

        const firstStageId = hiringFlow.hiringFlowStages[0]?.id;

        const candidateProgressId = await prisma.$transaction(async (tx) => {
            const candidateProgress = await tx.candidateProgress.create({
                data: {
                    jobUserId: jobUserId,
                    hiringFlowId: hiringFlowId,
                    currentStageId: firstStageId,
                    status: 'IN_PROGRESS'
                }
            });

            for (let i = 0; i < hiringFlow.hiringFlowStages.length; i++) {
                const stage = hiringFlow.hiringFlowStages[i];
                const isFirstStage = i === 0;

                await tx.stageProgress.create({
                    data: {
                        candidateProgressId: candidateProgress.id,
                        stageId: stage.id,
                        name: stage.stageName,
                        description: '',
                        stageType: stage.stageType,
                        status: isFirstStage ? 'IN_PROGRESS' : 'NOT_STARTED',
                        startedAt: isFirstStage ? new Date() : null
                    }
                });
            }

            return candidateProgress.id;
        });

        return await prisma.candidateProgress.findUnique({
            where: { id: candidateProgressId },
            include: candidateProgressGraphInclude
        });

    } catch (error) {
        if (error.code === 'P2002') {
            return prisma.candidateProgress.findUnique({
                where: { jobUserId },
                include: candidateProgressGraphInclude
            });
        }
        console.error(`[CANDIDATE PROGRESS INIT ERROR] Failed to initialize ${jobType} progress:`, error);
        throw error;
    }
}

/**
 * Advance candidate progress. Flat model: complete/reject/skip the current stage
 * (levelId is ignored — kept for call-site compatibility).
 */
export async function advanceCandidateProgress(prisma, candidateId, status, options = {}, fastify = null) {
    const {
        stageScore,
        feedbackNotes,
        rejectionReason,
        autoAdvance,
        jobType = JOB_TYPES.SOURCING
    } = options;

    console.log(`[ADVANCE PROGRESS] Starting advancement for ${jobType} - Candidate: ${candidateId}, Status: ${status}`);

    const candidateProgress = await prisma.candidateProgress.findUnique({
        where: { jobUserId: candidateId },
        include: {
            hiringFlow: {
                include: {
                    hiringFlowStages: {
                        orderBy: { stageOrder: 'asc' }
                    }
                }
            },
            currentStage: true,
            stageProgressItems: {
                include: {
                    attempts: true,
                    stage: true
                }
            },
            jobUser: {
                select: {
                    job: {
                        select: {
                            id: true,
                            organizationId: true
                        }
                    }
                }
            }
        }
    });

    if (!candidateProgress) {
        throw new Error(`Candidate progress not found for ${jobType} candidate: ${candidateId}`);
    }

    const currentStageProgress = candidateProgress.stageProgressItems.find(
        sp => sp.stageId === candidateProgress.currentStageId
    );

    if (!currentStageProgress) {
        throw new Error(`Current stage progress not found for ${jobType} candidate: ${candidateId}`);
    }

    console.log(`[ADVANCE PROGRESS] Current stage: ${currentStageProgress.name} (${currentStageProgress.stageType}) for ${jobType}`);

    let shouldAutoAdvance = autoAdvance;
    if (shouldAutoAdvance === undefined) {
        try {
            const stageIndex = candidateProgress.hiringFlow.hiringFlowStages.findIndex(
                stage => stage.id === candidateProgress.currentStageId
            );
            const nextStage = candidateProgress.hiringFlow.hiringFlowStages[stageIndex + 1];
            if (nextStage) {
                if (nextStage.stageType === 'OFFER' || nextStage.stageType === 'HIRING') {
                    shouldAutoAdvance = true;
                    console.log(`[AUTO ADVANCE] Next stage is ${nextStage.stageType} — always advance (manual stage)`);
                } else {
                    const jobId = candidateProgress.jobUser.job.id;
                    const nextStageSettings = await prisma.jobSettings.findFirst({
                        where: { jobId, settingType: nextStage.stageType }
                    });
                    shouldAutoAdvance = nextStageSettings?.autoStartProgress ?? false;
                    console.log(`[AUTO ADVANCE] DB lookup for next stage ${nextStage.stageType}: autoStartProgress=${shouldAutoAdvance}`);
                }
            } else {
                shouldAutoAdvance = false;
                console.log(`[AUTO ADVANCE] No next stage — cannot advance`);
            }
        } catch (lookupErr) {
            console.error(`[AUTO ADVANCE] DB lookup failed, defaulting to false:`, lookupErr.message);
            shouldAutoAdvance = false;
        }
    }
    console.log(`[ADVANCE PROGRESS] autoAdvance resolved: ${shouldAutoAdvance} (explicitly provided: ${autoAdvance !== undefined})`);

    const creditService = new LevelCreditConsumptionService(prisma);
    let creditTransactionId = null;
    const organizationId = candidateProgress.jobUser.job.organizationId;
    const jobId = candidateProgress.jobUser.job.id;
    const stageType = currentStageProgress.stageType;

    const WORKFLOW_BILLED_TYPES = ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'];
    const billOnComplete = status === 'COMPLETED' && !WORKFLOW_BILLED_TYPES.includes(stageType);

    // Workflow types already deduct per attempt from that type's pool.
    // OFFER/HIRING still bill here on complete.
    if (billOnComplete) {
        try {
            console.log(`[CREDIT MANAGEMENT] Checking credits for ${jobType} - ${stageType} completion`);
            const hasCredits = await creditService.checkCreditAvailability(organizationId, stageType);
            if (!hasCredits) {
                throw new Error(`Insufficient credits for ${jobType} ${stageType} stage completion. Please add more credits to your organization.`);
            }

            const reservationResult = await creditService.reserveCreditsForLevel(organizationId, stageType, {
                stageProgressId: currentStageProgress.id,
                candidateId,
                jobId,
                name: currentStageProgress.name || stageType,
                jobType
            });

            creditTransactionId = reservationResult.transactionId;
            console.log(`[CREDIT MANAGEMENT] ✅ Reserved ${reservationResult.creditConsumed} ${stageType} credits for stage ${currentStageProgress.id}`);
        } catch (creditError) {
            console.error(`[CREDIT MANAGEMENT ERROR] Credit reservation failed for ${jobType}:`, creditError.message);
            throw new Error(`Cannot complete ${jobType} stage: ${creditError.message}`);
        }
    }

    try {
        const updatedStageProgress = await prisma.stageProgress.update({
            where: { id: currentStageProgress.id },
            data: {
                status: status,
                completedAt: ['COMPLETED', 'SKIPPED', 'REJECTED', 'FAILED'].includes(status) ? new Date() : undefined,
                stageScore,
                feedbackNotes
            }
        });

        console.log(`[STAGE UPDATE] Updated ${jobType} stage progress: ${currentStageProgress.name} -> ${status}`);

        // A skipped stage must not leave a pending auto-call queued against it.
        if (status === 'SKIPPED') {
            try {
                await cancelScheduledAttemptsForStage(prisma, currentStageProgress.id, {
                    reason: feedbackNotes || 'Stage skipped',
                });
            } catch (cancelError) {
                console.error(`[STAGE UPDATE] Failed to cancel scheduled calls for skipped stage:`, cancelError);
            }
        }

        if (billOnComplete && creditTransactionId) {
            try {
                await creditService.confirmLevelCreditConsumption(organizationId, stageType, {
                    stageProgressId: currentStageProgress.id,
                    candidateId,
                    jobId,
                    name: currentStageProgress.name || stageType,
                    jobType
                }, creditTransactionId);
                console.log(`[CREDIT MANAGEMENT] ✅ Confirmed credit consumption for ${jobType} ${stageType} stage completion`);
            } catch (confirmError) {
                console.error(`[CREDIT MANAGEMENT ERROR] Credit confirmation failed for ${jobType}, but stage completion succeeded:`, confirmError.message);
            }
        }

        if (status === 'COMPLETED' || status === 'SKIPPED') {
            const actualStageScore = updatedStageProgress.stageScore || stageScore || 0;
            console.log(`[STAGE ADVANCE] Advancing ${jobType} candidate to next stage with score: ${actualStageScore}, autoProgression: ${shouldAutoAdvance}`);
            return await advanceToNextStageWithAutoProgression(
                prisma, candidateProgress, currentStageProgress, jobType, actualStageScore, fastify, shouldAutoAdvance
            );
        }

        if (status === 'REJECTED') {
            try {
                const { calculateCandidateScore } = await import('./scoreCalculationService.js');
                const candidateScore = await calculateCandidateScore(prisma, candidateId, jobType);
                console.log(`[REJECTION] ${jobType} candidate score for rejected candidate: ${candidateScore}`);

                return await prisma.candidateProgress.update({
                    where: { id: candidateProgress.id },
                    data: {
                        status: 'REJECTED',
                        rejectionReason,
                        completedAt: new Date(),
                        overallScore: candidateScore
                    },
                    include: candidateProgressGraphInclude
                });
            } catch (scoreError) {
                console.error(`[REJECTION ERROR] Failed to calculate score for ${jobType} rejected candidate:`, scoreError);
                return await prisma.candidateProgress.update({
                    where: { id: candidateProgress.id },
                    data: {
                        status: 'REJECTED',
                        rejectionReason,
                        completedAt: new Date()
                    },
                    include: candidateProgressGraphInclude
                });
            }
        }

        return await prisma.candidateProgress.findUnique({
            where: { jobUserId: candidateId },
            include: candidateProgressGraphInclude
        });
    } catch (stageUpdateError) {
        if (billOnComplete && creditTransactionId) {
            try {
                await creditService.revertLevelCreditConsumption(organizationId, stageType, {
                    stageProgressId: currentStageProgress.id,
                    candidateId,
                    jobId,
                    name: currentStageProgress.name || stageType,
                    jobType
                }, creditTransactionId);
                console.log(`[CREDIT MANAGEMENT] ↩️ Reverted credit consumption for ${jobType} due to stage completion failure`);
            } catch (revertError) {
                console.error(`[CREDIT MANAGEMENT ERROR] Credit reversion failed for ${jobType}:`, revertError.message);
            }
        }
        throw stageUpdateError;
    }
}

/**
 * Advance to next stage with optional auto-progression.
 */
async function advanceToNextStageWithAutoProgression(prisma, candidateProgress, currentStageProgress, jobType = JOB_TYPES.SOURCING, stageScore = 0, fastify = null, shouldAutoProgress = true) {
    console.log(`[DEBUG] advanceToNextStageWithAutoProgression called with stageScore: ${stageScore}, jobType: ${jobType}`);
    const currentStageOrder = candidateProgress.hiringFlow.hiringFlowStages.findIndex(
        stage => stage.id === currentStageProgress.stageId
    );

    const nextStage = candidateProgress.hiringFlow.hiringFlowStages[currentStageOrder + 1];

    if (nextStage) {
        const nextStageProgress = candidateProgress.stageProgressItems.find(
            sp => sp.stageId === nextStage.id
        );

        if (nextStageProgress) {
            console.log(`[STAGE ADVANCEMENT] ${jobType} advancing to next stage: ${nextStage.stageName} (ID: ${nextStage.id})`);

            await prisma.stageProgress.update({
                where: { id: nextStageProgress.id },
                data: {
                    status: 'IN_PROGRESS',
                    startedAt: new Date()
                }
            });

            await prisma.candidateProgress.update({
                where: { id: candidateProgress.id },
                data: { currentStageId: nextStage.id }
            });

            await prisma.jobUser.update({
                where: { id: candidateProgress.jobUserId },
                data: {
                    currentStage: nextStage.stageType,
                    currentStageUpdatedAt: new Date()
                }
            });

            console.log(`[STAGE ADVANCEMENT] ✅ ${jobType} candidate advanced to stage: ${nextStage.stageName}`);

            if (shouldAutoProgress) {
                try {
                    const jobId = candidateProgress.jobUser.job.id;
                    const organizationId = candidateProgress.jobUser.job.organizationId;
                    await checkAndTriggerAutoProgression(
                        prisma, candidateProgress.jobUserId, nextStage, currentStageProgress.stageType,
                        stageScore, jobType, fastify, jobId, organizationId
                    );
                } catch (autoProgressError) {
                    console.error(`[AUTO PROGRESSION ERROR] Failed to auto-progress ${jobType} for stage ${nextStage.stageType}:`, autoProgressError);
                }
            } else {
                console.log(`[STAGE ADVANCEMENT] ⏸️ Auto-progression skipped for ${nextStage.stageType} (shouldAutoProgress=false).`);
            }
        } else {
            console.log(`[STAGE ADVANCEMENT] ⚠️ ${jobType} next stage progress record not found for stage: ${nextStage.stageName}`);
        }
    } else {
        console.log(`[STAGE ADVANCEMENT] 🎉 ${jobType} candidate has completed all stages in the hiring flow!`);

        try {
            const { calculateCandidateScore } = await import('./scoreCalculationService.js');
            const candidateScore = await calculateCandidateScore(prisma, candidateProgress.jobUserId, jobType);
            console.log(`[COMPLETION] ${jobType} final candidate score: ${candidateScore}`);

            await prisma.candidateProgress.update({
                where: { id: candidateProgress.id },
                data: {
                    status: 'COMPLETED',
                    completedAt: new Date(),
                    overallScore: candidateScore
                }
            });
        } catch (scoreError) {
            console.error(`[COMPLETION ERROR] Failed to calculate final score for ${jobType}:`, scoreError);
            await prisma.candidateProgress.update({
                where: { id: candidateProgress.id },
                data: {
                    status: 'COMPLETED',
                    completedAt: new Date()
                }
            });
        }
    }

    return await prisma.candidateProgress.findUnique({
        where: { jobUserId: candidateProgress.jobUserId },
        include: candidateProgressGraphInclude
    });
}

async function checkAndTriggerAutoProgression(prisma, candidateId, nextStage, currentStageType, stageScore, jobType, fastify = null, jobId = null, organizationId = null) {
    if (nextStage.stageType === 'OFFER' || nextStage.stageType === 'HIRING') {
        console.log(`[AUTO PROGRESSION] Skipping auto-progression for manual stage: ${nextStage.stageType}`);
        return;
    }

    try {
        if (!jobId || !organizationId) {
            const candidateProgress = await prisma.candidateProgress.findUnique({
                where: { jobUserId: candidateId },
                include: {
                    jobUser: {
                        select: {
                            job: {
                                select: { id: true, organizationId: true }
                            }
                        }
                    }
                }
            });

            if (!candidateProgress) {
                console.warn(`[AUTO PROGRESSION] Candidate progress not found for ID: ${candidateId}`);
                return;
            }

            jobId = candidateProgress.jobUser.job.id;
            organizationId = candidateProgress.jobUser.job.organizationId;
        }

        const [completedStageSettings, nextStageSettings] = await Promise.all([
            prisma.jobSettings.findFirst({
                where: { jobId, settingType: currentStageType }
            }),
            prisma.jobSettings.findFirst({
                where: { jobId, settingType: nextStage.stageType }
            })
        ]);

        if (!nextStageSettings) {
            console.log(`[AUTO PROGRESSION] No job settings found for ${nextStage.stageType} stage - skipping auto-progression`);
            return;
        }

        if (!nextStageSettings.autoStartProgress) {
            console.log(`[AUTO PROGRESSION] Auto-progression disabled for ${nextStage.stageType} stage`);
            return;
        }

        const thresholdScore = completedStageSettings?.autoPassScore || 0;
        console.log(`[AUTO PROGRESSION] Threshold check for ${currentStageType}: Score=${stageScore}, Threshold=${thresholdScore}`);

        if (currentStageType !== 'OFFER' && currentStageType !== 'HIRING') {
            if (stageScore < thresholdScore) {
                console.log(`[AUTO PROGRESSION] ❌ Score (${stageScore}) below threshold (${thresholdScore}) for ${currentStageType}. Skipping auto-progression for ${nextStage.stageType}.`);
                return;
            }
        }

        console.log(`[AUTO PROGRESSION] 🚀 Score meets threshold - initiating auto-progression for ${nextStage.stageType}...`);

        const autoProgression = (await import('../autoProgression/index.js')).default;

        const autoProgressResult = await autoProgression({
            stageType: nextStage.stageType,
            candidateId: candidateId,
            prisma: prisma,
            fastify: fastify,
            options: {
                jobId: jobId,
                organizationId: organizationId
            }
        });

        if (autoProgressResult.success) {
            console.log(`[AUTO PROGRESSION] ✅ Successfully initiated auto-progression for ${nextStage.stageType}: ${autoProgressResult.message}`);
        } else {
            console.warn(`[AUTO PROGRESSION] ⚠️ Auto-progression failed for ${nextStage.stageType}: ${autoProgressResult.message}`);

            try {
                const { findStageProgressForStage } = await import('../utils/attemptService.js');
                const stageProgress = await findStageProgressForStage(prisma, candidateId, nextStage.stageType);

                if (stageProgress) {
                    await prisma.levelAttempt.create({
                        data: {
                            stageProgressId: stageProgress.id,
                            status: 'FAILED',
                            startedAt: new Date(),
                            completedAt: new Date(),
                            summaryFeedback: `Auto-progression failed: ${autoProgressResult.message}`,
                            metaData: {
                                autoProgressionFailed: true,
                                failureReason: autoProgressResult.message,
                                failedAt: new Date().toISOString(),
                                stageType: nextStage.stageType,
                                requiresManualIntervention: true
                            }
                        }
                    });
                    console.log(`[AUTO PROGRESSION] Created failed attempt record for manual intervention`);
                }
            } catch (attemptError) {
                console.error(`[AUTO PROGRESSION] Failed to create failed attempt record:`, attemptError);
            }
        }

    } catch (error) {
        console.error(`[AUTO PROGRESSION ERROR] Failed to check/trigger auto-progression for ${nextStage.stageType}:`, error);

        try {
            const { findStageProgressForStage } = await import('../utils/attemptService.js');
            const stageProgress = await findStageProgressForStage(prisma, candidateId, nextStage.stageType);

            if (stageProgress) {
                await prisma.levelAttempt.create({
                    data: {
                        stageProgressId: stageProgress.id,
                        status: 'FAILED',
                        startedAt: new Date(),
                        completedAt: new Date(),
                        summaryFeedback: `Auto-progression error: ${error.message}`,
                        metaData: {
                            autoProgressionError: true,
                            errorMessage: error.message,
                            errorStack: error.stack,
                            failedAt: new Date().toISOString(),
                            stageType: nextStage.stageType,
                            requiresManualIntervention: true
                        }
                    }
                });
                console.log(`[AUTO PROGRESSION] Created failed attempt record for error tracking`);
            }
        } catch (attemptError) {
            console.error(`[AUTO PROGRESSION] Failed to create failed attempt record:`, attemptError);
        }
    }
}

/**
 * @deprecated Flat schema has no levels. Returns empty array for call-site compatibility.
 */
export async function findOrCreateLevelProgressItems(_prisma, stageProgressId) {
    console.log(`[LEVEL PROGRESS] No-op (flat schema) for stageProgressId=${stageProgressId}`);
    return [];
}

export async function skipCurrentStage(prisma, candidateId, skipReason = 'Stage skipped', jobType = JOB_TYPES.SOURCING, fastify = null) {
    console.log(`[SKIP STAGE] Skipping current stage for ${jobType} candidate: ${candidateId}`);

    return await advanceCandidateProgress(prisma, candidateId, 'SKIPPED', {
        feedbackNotes: skipReason,
        autoAdvance: true,
        jobType: jobType
    }, fastify);
}

export async function getCandidateProgressSummary(prisma, candidateId, jobType = JOB_TYPES.SOURCING) {
    const candidateProgress = await prisma.candidateProgress.findUnique({
        where: { jobUserId: candidateId },
        include: candidateProgressGraphInclude
    });

    if (!candidateProgress) {
        throw new Error(`${jobType} candidate progress not found: ${candidateId}`);
    }

    const totalStages = candidateProgress.hiringFlow.hiringFlowStages.length;
    const completedStages = candidateProgress.stageProgressItems.filter(sp => sp.status === 'COMPLETED').length;
    const progressPercentage = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;

    const currentStageProgress = candidateProgress.stageProgressItems.find(
        sp => sp.stageId === candidateProgress.currentStageId
    );

    const inProgressAttempt = currentStageProgress?.attempts?.find(a => a.status === 'IN_PROGRESS');

    return {
        ...candidateProgress,
        summary: {
            jobType,
            totalStages,
            completedStages,
            progressPercentage,
            currentStageInfo: {
                name: candidateProgress.currentStage?.stageName,
                type: candidateProgress.currentStage?.stageType,
                status: currentStageProgress?.status
            },
            // Compat: previously current level; now current stage / open attempt
            currentLevelInfo: currentStageProgress ? {
                name: currentStageProgress.name,
                status: currentStageProgress.status,
                description: currentStageProgress.description,
                attemptId: inProgressAttempt?.id ?? null
            } : null,
            overallStatus: candidateProgress.status
        }
    };
}

export default {
    initializeCandidateProgress,
    advanceCandidateProgress,
    findOrCreateLevelProgressItems,
    skipCurrentStage,
    getCandidateProgressSummary,
    JOB_TYPES
};
