/**
 * Post Organization Creation Email Trigger
 * Uses centralized email queue
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from '../../emailQueue.js';

export async function sendOrgCreationVerificationEmail(email, organizationDetails) {
  const {
    organizationName,
    adminName,
    organizationId,
  } = organizationDetails;

  const fullVerificationLink = `${process.env.FRONTEND_URL}/dashboard/verification-required`;

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.ORGANIZATION_CREATED,
    recipientEmail: email,
    recipientName: adminName,
    templateData: {
      organizationName,
      adminName,
      verificationLink: fullVerificationLink
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

export default { sendOrgCreationVerificationEmail };
