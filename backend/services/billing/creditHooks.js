/**
 * Credit Consumption Hooks
 * Real-time hooks triggered when credits are consumed.
 * Adapted for stable-production:
 *  - No RBAC dependencies
 *  - AuditLog uses userId (non-nullable) and 'details' (not description/metadata)
 *  - Uses creditAlertService for threshold monitoring
 */

import CreditAlertService from './creditAlertService.js';
import { getLogger } from '../logging/logger.js';
const logger = getLogger('billing', 'creditHooks');

class CreditHooks {
  constructor(prisma) {
    this.prisma = prisma;
    this.creditAlertService = new CreditAlertService(prisma);

    // Non-critical features that can be paused at 90% threshold
    this.NON_CRITICAL_FEATURES = [
      'AI_SCREENING_SUGGESTIONS',
      'CANDIDATE_ENRICHMENT',
      'AUTO_CATEGORIZATION',
      'PREDICTIVE_SCORING',
    ];

    // Critical features that must NOT be paused
    this.CRITICAL_FEATURES = [
      'INTERVIEW',
      'ASSESSMENT_IN_PROGRESS',
      'SCREENING_IN_PROGRESS',
    ];
  }

  /**
   * Hook called whenever credits are consumed.
   * Updates OrganizationCredit and triggers alerts if thresholds crossed.
   *
   * @param {Object} prisma
   * @param {Object} params - { organizationId, serviceType, amount, subscriptionId }
   */
  async onCreditConsumed(prisma, { organizationId, serviceType, amount, subscriptionId }) {
    const db = prisma || this.prisma;
    const orgId = parseInt(organizationId);

    try {
      // Update consumed credits
      const updatedRecord = await db.organizationCredit.update({
        where: {
          organizationId_serviceType: {
            organizationId: orgId,
            serviceType,
          },
        },
        data: {
          consumedCredits: { increment: amount },
          lastUpdated: new Date(),
        },
        include: {
          organization: {
            select: { name: true },
          },
        },
      });

      // Log the credit transaction
      await db.creditTransaction.create({
        data: {
          organizationId: orgId,
          serviceType,
          creditType: 'CONSUMPTION',
          amount: -amount,
          transactionType: 'CONSUMED',
          description: `Credit consumed via ${serviceType}`,
          subscriptionId,
          createdAt: new Date(),
        },
      });

      // Check threshold and send alert if needed
      const alertResult = await this.creditAlertService.checkAndAlert(db, {
        organizationId: orgId,
        serviceType,
      });

      if (alertResult.alertSent) {
        logger.info(
          `[CreditHooks] Alert triggered: org=${orgId} service=${serviceType} threshold=${alertResult.threshold}`
        );
      }

      // If 90% threshold crossed, trigger auto-pause
      if (alertResult.threshold === 'action') {
        await this.autoPauseNonCriticalFeatures(db, { organizationId: orgId, serviceType });
      }

      const total =
        Number(updatedRecord.subscriptionCredits) + Number(updatedRecord.boosterCredits);
      const remaining = total - Number(updatedRecord.consumedCredits);

      return {
        success: true,
        consumedCredits: amount,
        remainingCredits: remaining,
        alertTriggered: alertResult.alertSent,
        alertThreshold: alertResult.threshold,
      };
    } catch (error) {
      logger.error('[CreditHooks] Error in onCreditConsumed:', error);
      throw error;
    }
  }

  /**
   * Auto-pause non-critical AI features when the 90% threshold is crossed.
   * Persists flag in AuditLog since stable-prod schema lacks a flag.
   *
   * Note: AuditLog in stable-prod requires a userId (non-nullable), so we skip
   * the audit record here since this is a system-triggered action with no user context.
   * The AuditLog check is sufficient for traceability.
   *
   * @param {Object} prisma
   * @param {Object} params - { organizationId, serviceType }
   */
  async autoPauseNonCriticalFeatures(prisma, { organizationId, serviceType }) {
    const db = prisma || this.prisma;
    const orgId = parseInt(organizationId);

    try {
      // Stable-prod: We check AuditLog to see if already paused
      const isPaused = await this.areFeaturesPaused(db, orgId);

      // Already paused — no need to write again
      if (isPaused) {
        return { success: true, message: 'Features already paused' };
      }

      // Record audit log for pause action.
      // We need a userId for stable-prod AuditLog. If we can't find admin, we use a fallback.
      const organization = await db.organizations.findUnique({
        where: { id: orgId },
        select: {
          members: { where: { permission: true }, take: 1, select: { userId: true } },
          maintainerId: true
        }
      });
      
      const adminUserId = organization?.members?.[0]?.userId || organization?.maintainerId;
      
      if (adminUserId) {
        await db.auditLog.create({
          data: {
            userId: adminUserId,
            organizationId: orgId,
            action: 'AUTO_PAUSE_NON_CRITICAL_FEATURES',
            entityType: 'OrganizationCredit',
            entityId: String(orgId),
            status: 'SUCCESS',
            details: {
              serviceType,
              pauseReason: 'Credit threshold exceeded (90%)',
              pausedAt: new Date().toISOString()
            }
          }
        });
      }

      logger.warn(
        `[CreditHooks] Auto-paused non-critical features: org=${orgId} service=${serviceType}`
      );

      return {
        success: true,
        pausedFeatures: this.NON_CRITICAL_FEATURES,
        message: 'Non-critical AI features have been automatically paused',
      };
    } catch (error) {
      logger.error('[CreditHooks] Error in autoPauseNonCriticalFeatures:', error);
      // Best-effort — don't propagate
      return { success: false, error: error.message };
    }
  }

  /**
   * Resume non-critical features (called when credits are replenished or manually triggered).
   *
   * @param {Object} prisma
   * @param {Object} params - { organizationId }
   */
  async resumeNonCriticalFeatures(prisma, { organizationId }) {
    const db = prisma || this.prisma;
    const orgId = parseInt(organizationId);

    try {
      const isPaused = await this.areFeaturesPaused(db, orgId);

      if (!isPaused) {
        return { success: true, message: 'No features were paused' };
      }

      const organization = await db.organizations.findUnique({
        where: { id: orgId },
        select: {
          members: { where: { permission: true }, take: 1, select: { userId: true } },
          maintainerId: true
        }
      });
      
      const adminUserId = organization?.members?.[0]?.userId || organization?.maintainerId;

      if (adminUserId) {
        await db.auditLog.create({
          data: {
            userId: adminUserId,
            organizationId: orgId,
            action: 'AUTO_RESUME_CREDITS',
            entityType: 'OrganizationCredit',
            entityId: String(orgId),
            status: 'SUCCESS',
            details: {
              resumedAt: new Date().toISOString(),
              reason: 'Credit replenished'
            }
          }
        });
      }

      logger.info(`[CreditHooks] Resumed non-critical features: org=${orgId}`);

      return { success: true, message: 'Non-critical AI features have been resumed' };
    } catch (error) {
      logger.error('[CreditHooks] Error in resumeNonCriticalFeatures:', error);
      throw error;
    }
  }

  /**
   * Check whether non-critical features are currently paused for an org.
   *
   * @param {Object} prisma
   * @param {number} organizationId
   * @returns {boolean}
   */
  async areFeaturesPaused(prisma, organizationId) {
    const db = prisma || this.prisma;
    const orgId = parseInt(organizationId);

    const latestAction = await db.auditLog.findFirst({
      where: {
        organizationId: orgId,
        action: { in: ['AUTO_PAUSE_NON_CRITICAL_FEATURES', 'AUTO_RESUME_CREDITS'] }
      },
      orderBy: { createdAt: 'desc' }
    });

    return latestAction?.action === 'AUTO_PAUSE_NON_CRITICAL_FEATURES';
  }

  /**
   * Convenience wrapper: consume credits AND trigger the alert hook.
   * Delegates actual credit deduction to CreditManagementService,
   * then fires onCreditConsumed for threshold monitoring.
   *
   * @param {Object} params - { organizationId, serviceType, amount, subscriptionId, prisma }
   */
  async consumeWithAlert(params) {
    const { organizationId, serviceType, amount, subscriptionId, prisma: providedPrisma } = params;
    const db = providedPrisma || this.prisma;

    const { default: CreditManagementService } = await import('./creditManagementService.js');
    const creditService = new CreditManagementService(db);

    // Consume credits via existing service
    const consumptionResult = await creditService.consumeCredits(
      organizationId,
      serviceType,
      amount,
      `Credit consumed via ${serviceType}`,
      { subscriptionId }
    );

    // Fire the post-consumption alert hook
    await this.onCreditConsumed(db, { organizationId, serviceType, amount, subscriptionId });

    return consumptionResult;
  }
}

export default CreditHooks;
