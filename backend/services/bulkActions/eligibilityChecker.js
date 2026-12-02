import { getLogger } from '../logging/logger.js';
const logger = getLogger('bulkActions', 'eligibilityChecker');

/**
 * Eligibility Checker (flat hiring flow)
 * Stage complete = COMPLETED/SKIPPED; "level in progress" = stage IN_PROGRESS.
 */

const ELIGIBILITY_RULES = {
  SCHEDULE_SCREENING_CALL: {
    requiredFields: [],
    requiredStage: 'SCREENING',
    checkPreviousStageScore: true,
    previousStageForScore: 'SOURCING',
    checkScheduledScreening: true,
  },
  CANCEL_SCREENING_CALL: {
    requiredFields: [],
    requiredStage: 'SCREENING',
    checkScheduledScreening: true,
    requireScheduledScreening: true,
  },
  RESCHEDULE_SCREENING_CALL: {
    requiredFields: [],
    requiredStage: 'SCREENING',
    checkScheduledScreening: true,
    requireScheduledScreening: true,
  },
  ADD_TO_ASSESSMENT: {
    requiredFields: ['email'],
    requiredStage: 'ASSESSMENT',
    requiredStageStatus: 'IN_PROGRESS',
    checkPreviousStageScore: true,
    previousStageForScore: 'SCREENING',
    checkNoExistingAssessment: true,
  },
  ADVANCE_STAGE: {
    requiredFields: [],
    checkInProgressLevel: true,
  },
  SEND_NOTIFICATION: {
    requiredFields: ['email'],
  },
  SCHEDULE_INTERVIEW: {
    requiredFields: [],
    requiredStage: 'INTERVIEW',
  },
  ARCHIVE_CANDIDATES: {
    requiredFields: [],
    checkNotArchived: true,
  },
};

export class EligibilityChecker {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async checkCandidates(candidates, actionType, jobId, actionConfig = {}) {
    const rules = ELIGIBILITY_RULES[actionType];
    if (!rules) {
      const errorMessage = `Unknown action type: ${actionType} for job ${jobId}`;
      logger.warn(`[ELIGIBILITY CHECKER] ${errorMessage}`);

      if (this.logger) {
        this.logger.warn({ actionType, jobId }, errorMessage);
      }

      return candidates.map((c) => ({
        ...c,
        selected: false,
        eligibilityStatus: 'INELIGIBLE',
        eligibilityReasons: [`Unknown action type: ${actionType}`],
      }));
    }

    const candidateIds = candidates.map((c) => c.id);

    let progressMap = new Map();
    if (rules.checkInProgressLevel || rules.checkCompletedStage || rules.requiredStage) {
      const progresses = await this.prisma.candidateProgress.findMany({
        where: { jobUserId: { in: candidateIds } },
        include: {
          stageProgressItems: {
            select: { id: true, status: true, stageType: true, stageId: true },
          },
        },
      });
      for (const cp of progresses) {
        progressMap.set(cp.jobUserId, cp);
      }
    }

    let previousStageScoreMap = new Map();
    if (rules.checkPreviousStageScore && candidateIds.length > 0) {
      const previousStageType = rules.previousStageForScore || 'SOURCING';
      const previousStages = await this.prisma.stageProgress.findMany({
        where: {
          stageType: previousStageType,
          candidateProgress: { jobUserId: { in: candidateIds } },
        },
        select: {
          stageScore: true,
          candidateProgress: { select: { jobUserId: true } },
        },
      });
      for (const sp of previousStages) {
        previousStageScoreMap.set(sp.candidateProgress.jobUserId, sp.stageScore);
      }
    }

    let scheduledScreeningMap = new Map();
    if (rules.checkScheduledScreening && candidateIds.length > 0) {
      const scheduledAttempts = await this.prisma.levelAttempt.findMany({
        where: {
          status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
          stageProgress: {
            stageType: 'SCREENING',
            candidateProgress: { jobUserId: { in: candidateIds } },
          },
        },
        include: {
          stageProgress: {
            include: {
              candidateProgress: { select: { jobUserId: true } },
            },
          },
        },
      });
      for (const attempt of scheduledAttempts) {
        const candidateId = attempt.stageProgress.candidateProgress.jobUserId;
        if (!scheduledScreeningMap.has(candidateId)) {
          scheduledScreeningMap.set(candidateId, []);
        }
        scheduledScreeningMap.get(candidateId).push({
          attemptId: attempt.id,
          status: attempt.status,
          scheduledAt: attempt.scheduledAt,
        });
      }
    }

    return candidates.map((candidate) => {
      const reasons = [];

      for (const field of rules.requiredFields || []) {
        if (!candidate[field]) {
          reasons.push(`Missing required field: ${field}`);
        }
      }

      if (rules.requiredStage && candidate.currentStage !== rules.requiredStage) {
        reasons.push(`Must be in ${rules.requiredStage} stage (currently: ${candidate.currentStage})`);
      }

      if (rules.requiredStageStatus && candidate.currentStageStatus !== rules.requiredStageStatus) {
        reasons.push(`Must have stage status ${rules.requiredStageStatus} (currently: ${candidate.currentStageStatus})`);
      }

      // Flat: "in-progress level" means stage IN_PROGRESS; stage done = COMPLETED/SKIPPED
      if (rules.checkInProgressLevel) {
        const progress = progressMap.get(candidate.id);

        if (actionType === 'ADVANCE_STAGE') {
          const hasInProgress = progress?.stageProgressItems?.some((sp) => sp.status === 'IN_PROGRESS');
          const hasCompletedStage = progress?.stageProgressItems?.some((sp) =>
            ['COMPLETED', 'SKIPPED'].includes(sp.status)
          );
          if (!hasInProgress && !hasCompletedStage) {
            reasons.push('No in-progress or completed stage found to advance');
          }
        } else if (rules.requiredStage) {
          const hasInProgress = progress?.stageProgressItems?.some(
            (sp) => sp.stageType === rules.requiredStage && sp.status === 'IN_PROGRESS'
          );
          if (!hasInProgress) {
            reasons.push(`No IN_PROGRESS stage found for ${rules.requiredStage}`);
          }
        } else {
          const hasInProgress = progress?.stageProgressItems?.some((sp) => sp.status === 'IN_PROGRESS');
          if (!hasInProgress) {
            reasons.push('No IN_PROGRESS stage found');
          }
        }
      }

      if (rules.checkCompletedStage) {
        const progress = progressMap.get(candidate.id);
        const currentStageProgress = progress?.stageProgressItems?.find(
          (sp) => sp.status === 'COMPLETED' || sp.status === 'SKIPPED'
        );
        if (!currentStageProgress) {
          reasons.push('Current stage is not completed');
        }
      }

      if (rules.checkNotArchived && candidate.deletedAt) {
        reasons.push('Candidate is already archived');
      }

      if (rules.checkNoExistingAssessment && candidate.assessmentCandidateId) {
        reasons.push('Candidate already has an active assessment');
      }

      if (rules.checkPreviousStageScore) {
        const previousScore = previousStageScoreMap.get(candidate.id);
        const minScore = actionConfig?.minScore;
        if (minScore !== undefined && minScore !== null) {
          if (previousScore === null || previousScore === undefined) {
            reasons.push('No score available from previous stage (SOURCING)');
          } else if (Number(previousScore) < Number(minScore)) {
            reasons.push(`Previous stage score (${previousScore}) is below minimum threshold (${minScore})`);
          }
        }
      }

      let hasScheduledScreening = false;
      let scheduledScreeningInfo = null;
      if (rules.checkScheduledScreening) {
        const existingScheduled = scheduledScreeningMap.get(candidate.id);
        if (existingScheduled && existingScheduled.length > 0) {
          hasScheduledScreening = true;
          scheduledScreeningInfo = existingScheduled;
        }
      }

      if (rules.requireScheduledScreening && !hasScheduledScreening) {
        reasons.push('No scheduled screening call found to cancel/reschedule');
      }

      const isEligible = reasons.length === 0;
      return {
        id: candidate.id,
        name: candidate.name || `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
        email: candidate.email,
        phone: candidate.phone,
        currentStage: candidate.currentStage,
        stageStatus: candidate.stageStatus,
        appliedAt: candidate.createdAt,
        assessmentCandidateId: candidate.assessmentCandidateId,
        ...(rules.checkPreviousStageScore && { previousStageScore: previousStageScoreMap.get(candidate.id) ?? null }),
        selected: isEligible,
        eligibilityStatus: isEligible
          ? (hasScheduledScreening ? 'ELIGIBLE_RESCHEDULE' : 'ELIGIBLE')
          : 'INELIGIBLE',
        eligibilityReasons: reasons,
        ...(hasScheduledScreening && { scheduledScreening: scheduledScreeningInfo }),
      };
    });
  }

  static getActionRequirements(actionType) {
    const rules = ELIGIBILITY_RULES[actionType] || {};
    return {
      actionType,
      requiredFields: rules.requiredFields || [],
      requiredStage: rules.requiredStage || null,
      requiredStageStatus: rules.requiredStageStatus || null,
      previousStageForScore: rules.previousStageForScore || null,
      ...(rules.checkPreviousStageScore && { requiresPreviousStageScore: true }),
      ...(rules.checkScheduledScreening && { supportsReschedule: true }),
    };
  }
}
