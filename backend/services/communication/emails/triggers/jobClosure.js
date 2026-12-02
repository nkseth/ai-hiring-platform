/**
 * Job Closure Email Trigger
 * Uses centralized email queue
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from '../../emailQueue.js';

export async function sendJobClosureEmail(email, jobDetails) {
  const {
    jobTitle,
    jobId,
    closedBy,
    closureDate,
    totalApplications = 0,
    organizationName,
    organizationId,
    userName = closedBy || '',
    location = '',
    dashboardLink = "https://hireflow.example.com/dashboard"
  } = jobDetails;

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.JOB_CLOSED,
    recipientEmail: email,
    templateData: {
      jobTitle,
      jobId,
      closedBy,
      actorName: closedBy,
      closureDate,
      actionDate: closureDate,
      totalApplications,
      organizationName,
      userName,
      location,
      dashboardLink
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

export default { sendJobClosureEmail };
