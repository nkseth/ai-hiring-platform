/**
 * Job Deletion Email Trigger
 * Uses centralized email queue
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from '../../emailQueue.js';

export async function sendJobDeletionEmail(email, jobDetails) {
  const {
    jobTitle,
    jobId,
    deletedBy,
    deletionDate,
    deletionReason = "Not specified",
    totalApplications = 0,
    interviewedCandidates = 0,
    organizationName,
    organizationId,
    userName = deletedBy || '',
    location = '',
    dashboardLink = "https://hireflow.example.com/dashboard"
  } = jobDetails;

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.JOB_DELETED,
    recipientEmail: email,
    templateData: {
      jobTitle,
      jobId,
      deletedBy,
      actorName: deletedBy,
      deletionDate,
      actionDate: deletionDate,
      deletionReason,
      totalApplications,
      interviewedCandidates,
      organizationName,
      userName,
      location,
      dashboardLink
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

export default { sendJobDeletionEmail };
