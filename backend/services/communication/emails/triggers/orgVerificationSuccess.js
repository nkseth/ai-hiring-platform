/**
 * Organization Verification Success Email Trigger
 * Uses centralized email queue
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from '../../emailQueue.js';

export async function sendOrgVerificationSuccessEmail(email, organizationDetails) {
  const {
    organizationName,
    adminName,
    organizationId,
    dashboardLink = "https://hireflow.example.com/dashboard"
  } = organizationDetails;

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.ORGANIZATION_VERIFIED,
    recipientEmail: email,
    recipientName: adminName,
    templateData: {
      organizationName,
      adminName,
      dashboardUrl: dashboardLink
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

export default { sendOrgVerificationSuccessEmail };
