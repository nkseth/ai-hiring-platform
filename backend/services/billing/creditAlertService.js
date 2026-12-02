import { getLogger } from '../logging/logger.js';
const logger = getLogger('billing', 'creditAlertService');

/**
 * Credit Alert Service
 * Handles credit monitoring alerts at 50%, 80%, 90% thresholds
 * Real-time check on credit deduction, configurable thresholds, notification via email/in-app
 */

class CreditAlertService {
  constructor(prisma) {
    this.prisma = prisma;
    
    // Default thresholds
    this.DEFAULT_THRESHOLDS = {
      warning: 50,
      critical: 80,
      action: 90
    };
    
    // Threshold levels in order
    this.THRESHOLD_LEVELS = ['warning', 'critical', 'action'];
  }

  /**
   * Calculate current credit usage percentage
   * @param {Object} prisma - Prisma instance
   * @param {Object} params - { organizationId, serviceType }
   * @returns {Object} { threshold, shouldAlert, percentage }
   */
  async checkThreshold(prisma, { organizationId, serviceType }) {
    const orgId = parseInt(organizationId);
    
    // Get credit record
    const creditRecord = await prisma.organizationCredit.findUnique({
      where: {
        organizationId_serviceType: {
          organizationId: orgId,
          serviceType
        }
      }
    });

    if (!creditRecord) {
      return {
        threshold: null,
        shouldAlert: false,
        percentage: 0,
        message: 'No credit record found'
      };
    }

    const totalCredits = Number(creditRecord.subscriptionCredits) + Number(creditRecord.boosterCredits);
    const consumedCredits = Number(creditRecord.consumedCredits);
    
    if (totalCredits === 0) {
      return {
        threshold: null,
        shouldAlert: false,
        percentage: 0,
        message: 'No credits available'
      };
    }

    const percentage = (consumedCredits / totalCredits) * 100;
    
    // Get custom thresholds for organization
    const customThresholds = await this.getCustomThresholds(prisma, orgId);
    
    // Determine which threshold(s) have been crossed
    const crossedThresholds = [];
    
    if (percentage >= customThresholds.action) {
      crossedThresholds.push('action');
    } else if (percentage >= customThresholds.critical) {
      crossedThresholds.push('critical');
    } else if (percentage >= customThresholds.warning) {
      crossedThresholds.push('warning');
    }

    // Get the highest threshold that has been crossed
    const highestThreshold = crossedThresholds.length > 0 
      ? crossedThresholds[crossedThresholds.length - 1]
      : null;

    // Check if we should alert (threshold crossed and not already alerted)
    let shouldAlert = false;
    if (highestThreshold) {
      const lastAlerted = creditRecord.lastAlertedThreshold;
      
      // Determine the index of the current highest threshold
      const currentIndex = this.THRESHOLD_LEVELS.indexOf(highestThreshold);
      const lastAlertedIndex = lastAlerted ? this.THRESHOLD_LEVELS.indexOf(lastAlerted) : -1;
      
      // Alert if we haven't alerted at this threshold level or crossed a higher one
      shouldAlert = currentIndex > lastAlertedIndex;
    }

    return {
      threshold: highestThreshold,
      shouldAlert,
      percentage: Math.round(percentage * 100) / 100,
      customThresholds,
      consumedCredits,
      totalCredits,
      availableCredits: totalCredits - consumedCredits
    };
  }

  /**
   * Get custom thresholds for organization (from Organization settings)
   * @param {Object} prisma - Prisma instance
   * @param {number} organizationId - Organization ID
   * @returns {Object} Custom thresholds or defaults
   */
  async getCustomThresholds(prisma, organizationId) {
    try {
      const organization = await prisma.organizations.findUnique({
        where: { id: organizationId },
        select: { settings: true }
      });

      if (organization?.settings?.creditAlertThresholds) {
        return {
          warning: organization.settings.creditAlertThresholds.warning ?? this.DEFAULT_THRESHOLDS.warning,
          critical: organization.settings.creditAlertThresholds.critical ?? this.DEFAULT_THRESHOLDS.critical,
          action: organization.settings.creditAlertThresholds.action ?? this.DEFAULT_THRESHOLDS.action
        };
      }
    } catch (error) {
      logger.error(`[CREDIT ALERT] Failed to fetch custom thresholds for org ${organizationId}:`, error.message);
    }

    return { ...this.DEFAULT_THRESHOLDS };
  }

  /**
   * Send alert notification
   * @param {Object} prisma - Prisma instance
   * @param {Object} params - { organizationId, threshold, percentage, serviceType }
   */
  async sendAlert(prisma, { organizationId, threshold, percentage, serviceType }) {
    const orgId = parseInt(organizationId);
    
    // Get organization and admin user
    const organization = await prisma.organizations.findUnique({
      where: { id: orgId },
      include: {
        userOrgs: {
          where: { role: 'OWNER' },
          include: { user: true },
        }
      }
    });

    if (!organization) {
      throw new Error(`Organization ${orgId} not found`);
    }

    const ownerUsers = organization.userOrgs.map((uo) => uo.user).filter(Boolean);
    if (ownerUsers.length === 0) {
      throw new Error(`No owner found for organization ${orgId}`);
    }

    const adminUser = ownerUsers[0];

    // Prepare notification data
    const notificationData = {
      organizationId: orgId,
      type: `CREDIT_${threshold.toUpperCase()}`,
      serviceType,
      thresholdType: threshold.toUpperCase(),
      recipientUserId: adminUser.id
    };

    // 1. Create NotificationLog record
    const notificationLog = await prisma.notificationLog.create({
      data: notificationData
    });

    // 2. Send email and in-app notification to ALL org owners
    for (const owner of ownerUsers) {
      await this.sendEmailAlert(prisma, {
        organizationId: orgId,
        adminEmail: owner.email,
        adminName: owner.firstName || 'Admin',
        organizationName: organization.name,
        threshold,
        percentage,
        serviceType
      });

      // 3. Create in-app notification
      try {
        await prisma.notification.create({
          data: {
            userId: owner.id,
            organizationId: orgId,
            title: this.getAlertTitle(threshold),
            message: this.getAlertMessage(threshold, percentage, serviceType),
            type: `CREDIT_${threshold.toUpperCase()}`,
            isRead: false
          }
        });
      } catch (error) {
        logger.error(`[CREDIT ALERT] Failed to create in-app notification for user ${owner.id} in org ${orgId}:`, error.message);
      }
    }

    // Update lastAlertedThreshold on credit record
    await prisma.organizationCredit.update({
      where: {
        organizationId_serviceType: {
          organizationId: orgId,
          serviceType
        }
      },
      data: {
        lastAlertedThreshold: threshold,
        lastAlertedAt: new Date()
      }
    });

    return {
      success: true,
      notificationLogId: notificationLog.id,
      threshold,
      percentage
    };
  }

  /**
   * Send email alert
   */
  async sendEmailAlert(prisma, { organizationId, adminEmail, adminName, organizationName, threshold, percentage, serviceType }) {
    const { EmailNotificationService } = await import('../communication/emailNotificationService.js');
    const emailService = new EmailNotificationService(prisma);

    const thresholdLabels = {
      warning: 'Warning',
      critical: 'Critical',
      action: 'Action Required'
    };

    const subject = `[${organizationName}] Credit Alert: ${thresholdLabels[threshold]} - ${percentage}% used`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: ${threshold === 'action' ? '#d32f2f' : threshold === 'critical' ? '#f57c00' : '#1976d2'};">
          Credit Alert: ${thresholdLabels[threshold]}
        </h2>
        <p>Dear ${adminName},</p>
        <p>Your organization <strong>${organizationName}</strong> has used <strong>${percentage}%</strong> of credits for the <strong>${serviceType}</strong> service.</p>
        
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Service:</strong> ${serviceType}</p>
          <p style="margin: 5px 0;"><strong>Usage:</strong> ${percentage}%</p>
          <p style="margin: 5px 0;"><strong>Status:</strong> ${thresholdLabels[threshold]}</p>
        </div>
        
        ${threshold === 'action' ? '<p><strong>Important:</strong> Non-critical AI features have been automatically paused to conserve remaining credits.</p>' : ''}
        
        <p>Please consider adding credits to avoid service interruption.</p>
        <p>
          <a href="https://hireflow.example.com/billing" style="display: inline-block; background-color: #1976d2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            Add Credits
          </a>
        </p>
        
        <p style="color: #666; font-size: 12px; margin-top: 20px;">
          This is an automated notification from HireFlow.
        </p>
      </div>
    `;

    try {
      await emailService.sendEmailImmediate({
        recipientEmail: adminEmail,
        recipientName: adminName,
        subject,
        htmlContent,
        textContent: `Your organization has used ${percentage}% of credits for ${serviceType}. ${threshold === 'action' ? 'Non-critical AI features have been paused.' : ''}`
      });
    } catch (error) {
      logger.error('[CreditAlertService] Failed to send email:', error.message);
      // Log but don't fail - email is secondary to creating the notification record
    }
  }

  /**
   * Get alert title based on threshold
   */
  getAlertTitle(threshold) {
    const titles = {
      warning: 'Credit Warning',
      critical: 'Critical Credit Alert',
      action: 'Action Required: Low Credits'
    };
    return titles[threshold] || 'Credit Alert';
  }

  /**
   * Get alert message based on threshold
   */
  getAlertMessage(threshold, percentage, serviceType) {
    const messages = {
      warning: `Your organization has used ${percentage}% of ${serviceType} credits.`,
      critical: `Critical: Your organization has used ${percentage}% of ${serviceType} credits. Please add more credits.`,
      action: `Action required: ${percentage}% of ${serviceType} credits used. Non-critical features have been paused.`
    };
    return messages[threshold] || `Credit usage at ${percentage}% for ${serviceType}.`;
  }

  /**
   * Configure custom thresholds for organization
   * @param {Object} prisma - Prisma instance
   * @param {Object} params - { organizationId, customThresholds }
   */
  async configureThresholds(prisma, { organizationId, customThresholds }) {
    const orgId = parseInt(organizationId);
    
    // Validate thresholds
    const { warning = 50, critical = 80, action = 90 } = customThresholds || {};
    
    if (warning >= critical || critical >= action || warning >= action) {
      throw new Error('Invalid thresholds: warning < critical < action must be true');
    }

    if (warning < 0 || critical < 0 || action < 0 || warning > 100 || critical > 100 || action > 100) {
      throw new Error('Thresholds must be between 0 and 100');
    }

    // Get current settings
    const organization = await prisma.organizations.findUnique({
      where: { id: orgId },
      select: { settings: true }
    });

    const currentSettings = organization?.settings || {};
    
    // Update settings with custom thresholds
    const updatedSettings = {
      ...currentSettings,
      creditAlertThresholds: { warning, critical, action }
    };

    await prisma.organizations.update({
      where: { id: orgId },
      data: { settings: updatedSettings }
    });

    return {
      success: true,
      customThresholds: { warning, critical, action }
    };
  }

  /**
   * Check and send alert if needed
   * Combines checkThreshold + sendAlert
   * Only alerts once per threshold level
   * @param {Object} prisma - Prisma instance
   * @param {Object} params - { organizationId, serviceType }
   */
  async checkAndAlert(prisma, { organizationId, serviceType }) {
    // Check current threshold
    const thresholdResult = await this.checkThreshold(prisma, { organizationId, serviceType });

    if (!thresholdResult.shouldAlert || !thresholdResult.threshold) {
      return {
        alertSent: false,
        ...thresholdResult
      };
    }

    // Send alert
    const alertResult = await this.sendAlert(prisma, {
      organizationId,
      threshold: thresholdResult.threshold,
      percentage: thresholdResult.percentage,
      serviceType
    });

    // If 90% threshold, trigger auto-pause
    if (thresholdResult.threshold === 'action') {
      await this.triggerAutoPause(prisma, { organizationId, serviceType });
    }

    return {
      alertSent: true,
      ...thresholdResult,
      alertResult
    };
  }

  /**
   * Trigger auto-pause of non-critical features at 90% threshold
   */
  async triggerAutoPause(prisma, { organizationId, serviceType }) {
    const orgId = parseInt(organizationId);
    

    // Create audit record for auto-pause
    await prisma.auditLog.create({
      data: {
        organizationId: orgId,
        action: 'AUTO_PAUSE_NON_CRITICAL_FEATURES',
        entityType: 'OrganizationCredit',
        entityId: orgId,
        description: `Non-critical AI features paused due to credit threshold (90%). Service: ${serviceType}`,
        metadata: JSON.stringify({
          serviceType,
          threshold: 'action',
          percentage: 90,
          triggeredAt: new Date().toISOString()
        })
      }
    });

    // Note: The actual feature pause logic would be implemented based on 
    // the specific AI features in use. This creates an audit record
    // and logs the action - the actual pausing is handled by the features themselves
    // checking credit availability before running.

    return {
      success: true,
      message: 'Non-critical features pause triggered'
    };
  }

  /**
   * Get current credit alert status for an organization
   * @param {Object} prisma - Prisma instance
   * @param {number} organizationId - Organization ID
   * @param {string} serviceType - Service type (optional)
   */
  async getAlertStatus(prisma, { organizationId, serviceType = null }) {
    const orgId = parseInt(organizationId);
    
    const whereClause = { organizationId: orgId };
    if (serviceType) {
      whereClause.serviceType = serviceType;
    }

    const creditRecords = await prisma.organizationCredit.findMany({
      where: whereClause
    });

    const customThresholds = await this.getCustomThresholds(prisma, orgId);

    const status = creditRecords.map(record => {
      const totalCredits = Number(record.subscriptionCredits) + Number(record.boosterCredits);
      const consumedCredits = Number(record.consumedCredits);
      const percentage = totalCredits > 0 ? (consumedCredits / totalCredits) * 100 : 0;

      // Determine current threshold level
      let currentThreshold = null;
      if (percentage >= customThresholds.action) {
        currentThreshold = 'action';
      } else if (percentage >= customThresholds.critical) {
        currentThreshold = 'critical';
      } else if (percentage >= customThresholds.warning) {
        currentThreshold = 'warning';
      }

      return {
        serviceType: record.serviceType,
        percentage: Math.round(percentage * 100) / 100,
        totalCredits,
        consumedCredits,
        availableCredits: totalCredits - consumedCredits,
        currentThreshold,
        lastAlertedThreshold: record.lastAlertedThreshold,
        lastAlertedAt: record.lastAlertedAt
      };
    });

    return {
      organizationId: orgId,
      customThresholds,
      services: status
    };
  }

  /**
   * Get alert history for an organization
   * @param {Object} prisma - Prisma instance
   * @param {number} organizationId - Organization ID
   * @param {Object} options - Query options
   */
  async getAlertHistory(prisma, { organizationId, limit = 50, offset = 0 }) {
    const orgId = parseInt(organizationId);

    const whereClause = {
      organizationId: orgId,
      type: {
        startsWith: 'CREDIT_'
      }
    };

    const [alerts, total] = await Promise.all([
      prisma.notificationLog.findMany({
        where: whereClause,
        orderBy: { sentAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.notificationLog.count({ where: whereClause })
    ]);

    return {
      alerts,
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    };
  }
}

export default CreditAlertService;
