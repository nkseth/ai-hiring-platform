// Email triggers index - exports all email trigger functions
export { sendOrgVerificationSuccessEmail } from './orgVerificationSuccess.js';
export { sendOrgCreationVerificationEmail } from './postOrgCreation.js';
export { sendJobClosureEmail } from './jobClosure.js';
export { sendJobDeletionEmail } from './jobDeletion.js';

// Billing notifications
export {
  sendLowCreditWarningEmail,
  sendCreditExhaustedEmail,
  sendSubscriptionExpiryWarningEmail,
  sendSubscriptionExpiredEmail
} from './billingNotifications.js';

// Re-export existing email functions from the main email service
export {
  sendResetPasswordEmail,
  sendEmailOtp,
  sendMobileOtp,
  sendOrganizationJoinEmail,
  sendOtpSms,
  sendInterviewCandidateEmail,
  sendInterviewParticipantEmail,
} from '../email.js';
