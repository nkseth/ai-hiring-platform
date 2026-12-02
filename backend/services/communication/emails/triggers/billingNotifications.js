/**
 * Billing Notification Email Triggers
 * Wrappers for billing emails using the centralized email queue
 * 
 * @deprecated Use services/communication/emailQueue.js instead
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from '../../emailQueue.js';

/**
 * Send low credit warning email
 */
export async function sendLowCreditWarningEmail(email, data) {
  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.LOW_CREDIT,
    recipientEmail: email,
    recipientName: data.adminName,
    templateData: {
      adminName: data.adminName,
      organizationName: data.organizationName,
      serviceType: data.serviceType,
      remainingCredits: data.remainingCredits,
      threshold: data.threshold,
      totalCredits: data.totalCredits,
      usagePercentage: data.totalCredits > 0 ? Math.round((1 - (data.remainingCredits / data.totalCredits)) * 100) : 0,
      upgradeUrl: data.upgradeUrl || 'https://hireflow.example.com/billing'
    },
    organizationId: data.organizationId || null,
    priority: PRIORITIES.HIGH
  });
}

/**
 * Send credit exhausted notification
 */
export async function sendCreditExhaustedEmail(email, data) {
  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.CREDIT_EXHAUSTED,
    recipientEmail: email,
    recipientName: data.adminName,
    templateData: {
      adminName: data.adminName,
      organizationName: data.organizationName,
      serviceType: data.serviceType,
      upgradeUrl: data.upgradeUrl || 'https://hireflow.example.com/billing'
    },
    organizationId: data.organizationId || null,
    priority: PRIORITIES.HIGH
  });
}

/**
 * Send subscription expiry warning email
 */
export async function sendSubscriptionExpiryWarningEmail(email, data) {
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Compute urgency variables based on days remaining
  const days = Number(data.daysRemaining) || 0;
  let urgencyBg, urgencyColor, urgencyTextColor, urgencyTitle, urgencyIcon, urgencyMessage, renewalButtonText;

  if (days <= 3) {
    urgencyBg = '#f8d7da';
    urgencyColor = '#dc3545';
    urgencyTextColor = '#721c24';
    urgencyTitle = 'Urgent: Subscription Expiring Soon';
    urgencyIcon = '🚨';
    urgencyMessage = `Your subscription expires in ${days} ${days === 1 ? 'day' : 'days'}! Renew immediately to avoid service interruption.`;
    renewalButtonText = 'Renew Now — Urgent';
  } else if (days <= 7) {
    urgencyBg = '#fff3cd';
    urgencyColor = '#ffc107';
    urgencyTextColor = '#856404';
    urgencyTitle = 'Subscription Expiring Soon';
    urgencyIcon = '⚠️';
    urgencyMessage = `Your subscription will expire in ${days} days. Renew soon to ensure uninterrupted service.`;
    renewalButtonText = 'Renew Subscription';
  } else {
    urgencyBg = '#d1ecf1';
    urgencyColor = '#17a2b8';
    urgencyTextColor = '#0c5460';
    urgencyTitle = 'Subscription Renewal Reminder';
    urgencyIcon = 'ℹ️';
    urgencyMessage = `Your subscription will expire in ${days} days. Consider renewing at your convenience.`;
    renewalButtonText = 'View Subscription';
  }

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.SUBSCRIPTION_EXPIRY_WARNING,
    recipientEmail: email,
    recipientName: data.adminName,
    templateData: {
      adminName: data.adminName,
      organizationName: data.organizationName,
      daysRemaining: data.daysRemaining,
      daysLabel: days === 1 ? 'day' : 'days',
      expiryDate: data.expiryDate,
      expiryDateFormatted: formatDate(data.expiryDate),
      currentPlan: data.currentPlan,
      planName: data.currentPlan,
      renewalUrl: data.renewalUrl || 'https://hireflow.example.com/billing',
      upgradeUrl: data.renewalUrl || 'https://hireflow.example.com/billing',
      urgencyBg,
      urgencyColor,
      urgencyTextColor,
      urgencyTitle,
      urgencyIcon,
      urgencyMessage,
      renewalButtonText
    },
    organizationId: data.organizationId || null,
    priority: PRIORITIES.HIGH
  });
}

/**
 * Send subscription expired email
 */
export async function sendSubscriptionExpiredEmail(email, data) {
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.SUBSCRIPTION_EXPIRED,
    recipientEmail: email,
    recipientName: data.adminName,
    templateData: {
      adminName: data.adminName,
      organizationName: data.organizationName,
      expiryDate: data.expiryDate,
      expiryDateFormatted: formatDate(data.expiryDate),
      currentPlan: data.currentPlan,
      planName: data.currentPlan,
      renewalUrl: data.renewalUrl || 'https://hireflow.example.com/billing',
      upgradeUrl: data.renewalUrl || 'https://hireflow.example.com/billing'
    },
    organizationId: data.organizationId || null,
    priority: PRIORITIES.HIGH
  });
}

export default {
  sendLowCreditWarningEmail,
  sendCreditExhaustedEmail,
  sendSubscriptionExpiryWarningEmail,
  sendSubscriptionExpiredEmail
};
