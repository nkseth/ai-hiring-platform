/**
 * Generic Score Calculation Service (flat hiring flow)
 * Scores are averaged from LevelAttempt rows hanging on StageProgress.
 */

import { JOB_TYPES } from './candidateProgressService.js';

const SCORE_WEIGHTS = {
    [JOB_TYPES.SOURCING]: {
        excludeStageTypes: ['OFFER', 'HIRING'],
        attemptScoreField: 'attemptScore',
        description: 'Resume and profile evaluation'
    },
    [JOB_TYPES.ASSESSMENT]: {
        excludeStageTypes: ['OFFER', 'HIRING'],
        attemptScoreField: 'attemptScore',
        description: 'Skills and competency assessment'
    },
    [JOB_TYPES.SCREENING]: {
        excludeStageTypes: ['OFFER', 'HIRING'],
        attemptScoreField: 'attemptScore',
        description: 'Initial candidate screening'
    },
    [JOB_TYPES.INTERVIEW]: {
        excludeStageTypes: ['OFFER', 'HIRING'],
        attemptScoreField: 'attemptScore',
        description: 'Interview evaluation'
    },
    [JOB_TYPES.ONBOARDING]: {
        excludeStageTypes: ['OFFER', 'HIRING'],
        attemptScoreField: 'attemptScore',
        description: 'Onboarding progress'
    },
    [JOB_TYPES.BACKGROUND_CHECK]: {
        excludeStageTypes: ['OFFER', 'HIRING'],
        attemptScoreField: 'attemptScore',
        description: 'Background verification'
    }
};

/**
 * Recalculate stage + candidate scores after an attempt is scored.
 */
export async function recalculateAllScores(prisma, levelAttemptId, jobType) {
    if (!jobType) {
        throw new Error("Job type is required for score recalculation");
    }
    try {
        const levelAttempt = await prisma.levelAttempt.findUnique({
            where: { id: levelAttemptId },
            include: {
                stageProgress: {
                    include: {
                        candidateProgress: true
                    }
                }
            }
        });

        if (!levelAttempt?.stageProgress) {
            console.log(`[SCORE CALC] Level attempt ${levelAttemptId} not found (or missing stageProgress) for ${jobType}`);
            return;
        }

        const stageProgressId = levelAttempt.stageProgress.id;
        const stageScore = await calculateStageScore(prisma, stageProgressId, jobType);
        console.log(`[SCORE CALC] Recalculated ${jobType} stage score: ${stageScore} for stage ${stageProgressId}`);

        if (stageScore !== null && stageScore !== undefined) {
            await prisma.stageProgress.update({
                where: { id: stageProgressId },
                data: { stageScore }
            });
            console.log(`[SCORE CALC] ✅ Updated ${jobType} stage progress ${stageProgressId} with score: ${stageScore}`);
        } else {
            console.log(`[SCORE CALC] ⚠️ ${jobType} stage score was null/undefined (${stageScore}), skipping stage progress update`);
        }

        await calculateCandidateScore(prisma, levelAttempt.stageProgress.candidateProgress.jobUserId, jobType);

        console.log(`[SCORE CALC] ✅ Recalculated all ${jobType} scores for level attempt ${levelAttemptId}`);
    } catch (error) {
        console.error(`[SCORE CALC ERROR] Error recalculating ${jobType} scores:`, error);
    }
}

/**
 * Average completed attempt scores for a stage.
 */
export async function calculateStageScore(prisma, stageProgressId, jobType = JOB_TYPES.SOURCING) {
    try {
        console.log(`[STAGE SCORE] 🔍 Calculating ${jobType} stage score for stage progress: ${stageProgressId}`);

        const scoreConfig = SCORE_WEIGHTS[jobType] || SCORE_WEIGHTS[JOB_TYPES.SOURCING];

        const stageProgress = await prisma.stageProgress.findUnique({
            where: { id: stageProgressId },
            include: {
                attempts: {
                    where: { status: 'COMPLETED' },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });

        if (!stageProgress || !stageProgress.attempts?.length) {
            console.log(`[STAGE SCORE] ❌ No completed attempts found for ${jobType} stage ${stageProgressId}`);
            return null;
        }

        const scoredAttempts = stageProgress.attempts.filter(
            a => a[scoreConfig.attemptScoreField] !== null && a[scoreConfig.attemptScoreField] !== undefined
        );

        console.log(`[STAGE SCORE] ✅ ${scoredAttempts.length} scored attempts out of ${stageProgress.attempts.length} completed for ${jobType}`);

        if (scoredAttempts.length === 0) {
            console.log(`[STAGE SCORE] ⚠️ No completed attempts with scores found for ${jobType} stage ${stageProgressId}`);
            return null;
        }

        // Prefer most recent scored attempt as stage score (flat model: one stage ≈ one attempt series)
        const latest = scoredAttempts[0];
        const averageScore = scoredAttempts.reduce((sum, a) => {
            const rawScore = a[scoreConfig.attemptScoreField];
            const score = parseFloat(rawScore) || 0;
            console.log(`[STAGE SCORE] 📈 ${jobType} Attempt ${a.id} score: ${score}`);
            return sum + score;
        }, 0) / scoredAttempts.length;

        console.log(`[STAGE SCORE] 🎯 ${jobType} STAGE SCORE: stage=${stageProgressId}, attempts=${scoredAttempts.length}, avg=${averageScore}, latest=${latest.id}`);
        return averageScore;
    } catch (error) {
        console.error(`[STAGE SCORE] ❌ ERROR calculating ${jobType} stage score:`, error);
        return null;
    }
}

export async function calculateCandidateScore(prisma, candidateId, jobType = JOB_TYPES.SOURCING) {
    try {
        console.log(`[CANDIDATE SCORE] Calculating overall ${jobType} candidate score for candidate: ${candidateId}`);

        const scoreConfig = SCORE_WEIGHTS[jobType] || SCORE_WEIGHTS[JOB_TYPES.SOURCING];

        const candidateProgress = await prisma.candidateProgress.findUnique({
            where: { jobUserId: candidateId },
            include: {
                stageProgressItems: {
                    where: {
                        status: 'COMPLETED',
                        stageScore: { not: null }
                    },
                    include: {
                        stage: {
                            select: {
                                stageType: true,
                                stageName: true
                            }
                        }
                    }
                }
            }
        });

        if (!candidateProgress || candidateProgress.stageProgressItems.length === 0) {
            console.log(`[CANDIDATE SCORE] No completed stages found for ${jobType} candidate: ${candidateId}`);
            return null;
        }

        const completedStages = candidateProgress.stageProgressItems.filter(stage => {
            const stageType = stage.stage?.stageType;
            const excludeFromScore = scoreConfig.excludeStageTypes.includes(stageType);
            if (excludeFromScore) {
                console.log(`[CANDIDATE SCORE] Excluding ${jobType} stage ${stage.stage?.stageName} (${stageType}) from overall score`);
            }
            return !excludeFromScore;
        });

        if (completedStages.length === 0) {
            console.log(`[CANDIDATE SCORE] No scoring stages found for ${jobType} candidate: ${candidateId}`);
            return null;
        }

        const totalScore = completedStages.reduce((sum, stage) => {
            const stageScore = parseFloat(stage.stageScore) || 0;
            console.log(`[CANDIDATE SCORE] ${jobType} stage ${stage.stage?.stageName}: ${stageScore}`);
            return sum + stageScore;
        }, 0);

        const averageScore = totalScore / completedStages.length;

        console.log(`[CANDIDATE SCORE] 🎯 ${jobType} overall=${averageScore} from ${completedStages.length} stages`);

        await prisma.candidateProgress.update({
            where: { id: candidateProgress.id },
            data: { overallScore: averageScore }
        });

        await prisma.jobUser.update({
            where: { id: candidateId },
            data: { overAllScore: Math.round(averageScore) }
        });

        return averageScore;
    } catch (error) {
        console.error(`[CANDIDATE SCORE] ❌ Error calculating ${jobType} candidate score:`, error);
        return null;
    }
}

export async function getCandidateScoreSummary(prisma, candidateId) {
    try {
        const allCandidateProgress = await prisma.candidateProgress.findMany({
            where: { jobUserId: candidateId },
            include: {
                stageProgressItems: {
                    where: {
                        status: 'COMPLETED',
                        stageScore: { not: null }
                    },
                    include: {
                        stage: {
                            select: {
                                stageType: true,
                                stageName: true
                            }
                        }
                    }
                }
            }
        });

        if (!allCandidateProgress || allCandidateProgress.length === 0) {
            return null;
        }

        const summary = {
            candidateId,
            overallScore: 0,
            jobTypeScores: {},
            totalStagesCompleted: 0,
            lastUpdated: new Date()
        };

        for (const progress of allCandidateProgress) {
            const jobType = JOB_TYPES.SOURCING;
            const scoreConfig = SCORE_WEIGHTS[jobType] || SCORE_WEIGHTS[JOB_TYPES.SOURCING];

            const scoringStages = progress.stageProgressItems.filter(stage => {
                const stageType = stage.stage?.stageType;
                return !scoreConfig.excludeStageTypes.includes(stageType);
            });

            if (scoringStages.length > 0) {
                const jobTypeScore = scoringStages.reduce((sum, stage) => {
                    return sum + (parseFloat(stage.stageScore) || 0);
                }, 0) / scoringStages.length;

                summary.jobTypeScores[jobType] = {
                    score: jobTypeScore,
                    stagesCompleted: scoringStages.length,
                    description: scoreConfig.description,
                    stages: scoringStages.map(stage => ({
                        name: stage.stage?.stageName,
                        type: stage.stage?.stageType,
                        score: stage.stageScore
                    }))
                };

                summary.totalStagesCompleted += scoringStages.length;
            }
        }

        const jobTypeKeys = Object.keys(summary.jobTypeScores);
        if (jobTypeKeys.length > 0) {
            const totalScore = jobTypeKeys.reduce((sum, jobType) => {
                return sum + summary.jobTypeScores[jobType].score;
            }, 0);
            summary.overallScore = totalScore / jobTypeKeys.length;
        }

        return summary;
    } catch (error) {
        console.error(`[SCORE SUMMARY] ❌ Error generating score summary:`, error);
        return null;
    }
}

export async function recalculateOverallCandidateScore(prisma, candidateId) {
    try {
        return await calculateCandidateScore(prisma, candidateId, JOB_TYPES.SOURCING);
    } catch (error) {
        console.error(`[RECALC SCORE] ❌ Error recalculating candidate score:`, error);
        return null;
    }
}

export default {
    recalculateAllScores,
    calculateStageScore,
    calculateCandidateScore,
    getCandidateScoreSummary,
    recalculateOverallCandidateScore,
    SCORE_WEIGHTS
};

export const legacyRecalculateAllScores = (prisma, levelAttemptId) =>
    recalculateAllScores(prisma, levelAttemptId, JOB_TYPES.SOURCING);

export const legacyCalculateStageScore = (prisma, stageProgressId) =>
    calculateStageScore(prisma, stageProgressId, JOB_TYPES.SOURCING);

export const legacyCalculateCandidateScore = (prisma, candidateId) =>
    calculateCandidateScore(prisma, candidateId, JOB_TYPES.SOURCING);
