/**
 * Interview Notification Service
 * Uses centralized email queue
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from '../../communication/emailQueue.js';
import { wrapWithBaseLayout } from '../../communication/templateRenderer.js';
import { getLogger } from '../../logging/logger.js';
const logger = getLogger('autoProgression', 'notifications');

/**
 * Send notification when no interview slots are available
 */
export async function sendNoSlotsNotification(fastify, { prisma, candidate, job, organization, organizationName, interviewerId }) {
  try {
    const db = fastify?.prisma || prisma;
    
    if (!db) {
      logger.error('[EMAIL] No database client available for notification');
      return;
    }
    
    const interviewer = await db.user.findUnique({
      where: { id: interviewerId },
      select: { email: true, firstName: true, lastName: true }
    });

    if (!interviewer?.email) {
      return;
    }

    const candidateName = `${candidate.firstName} ${candidate.lastName}`;
    const orgId = organization?.id || organization;
    
    await sendEmailWithFallback({
      emailType: EMAIL_TYPES.CUSTOM,
      recipientEmail: interviewer.email,
      recipientName: `${interviewer.firstName} ${interviewer.lastName}`,
      templateData: {
        subject: `Action Required: No Interview Slots Available for ${candidateName}`,
        htmlContent: wrapWithBaseLayout(`
          <div style="font-family: Arial, sans-serif;">
            <h2 style="color: #1f2937; margin-top: 0; margin-bottom: 16px;">No Interview Slots Available</h2>
            <p style="margin-bottom: 12px;">Hello <strong>${interviewer.firstName}</strong>,</p>
            <p style="margin-bottom: 12px;">We attempted to automatically schedule an interview for <strong>${candidateName}</strong> (${candidate.email}) for the position of <strong>${job.title}</strong>.</p>
            <p style="margin-bottom: 12px;">However, no available slots were found in your connected calendar.</p>
            <p style="margin-bottom: 0;">Please log in to your dashboard to add more availability or schedule this interview manually.</p>
          </div>
        `, { organizationName }),
        textContent: `Hello ${interviewer.firstName},\n\nWe attempted to automatically schedule an interview for ${candidateName} (${candidate.email}) for the position of ${job.title}, but no available slots were found in your connected calendar.\n\nPlease log in to your dashboard to add more availability or schedule this interview manually.`
      },
      organizationId: orgId,
      priority: PRIORITIES.HIGH
    });

  } catch (error) {
    logger.error('[EMAIL] Failed to send notification email:', error);
  }
}

/**
 * Send interview reminder notification
 */
export async function sendInterviewReminder(fastify, { prisma, candidate, job, organization, organizationName, interviewDateTime }) {
  try {
    const db = fastify?.prisma || prisma;
    
    if (!db || !candidate?.email) {
      return;
    }

    const candidateName = `${candidate.firstName} ${candidate.lastName}`;
    const scheduledDate = new Date(interviewDateTime);
    const orgId = organization?.id || organization;
    
    await sendEmailWithFallback({
      emailType: EMAIL_TYPES.INTERVIEW_REMINDER,
      recipientEmail: candidate.email,
      recipientName: candidateName,
      templateData: {
        candidateName,
        title: job.title,
        scheduledDate: scheduledDate.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
        scheduledTime: scheduledDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }),
        duration: 60,
        organization: organizationName,
        meetLink: '',
        description: '',
        position: job.title,
        jobTitle: job.title,
        year: scheduledDate.getFullYear()
      },
      organizationId: orgId,
      priority: PRIORITIES.MEDIUM
    });

  } catch (error) {
    logger.error('[EMAIL] Failed to send interview reminder:', error);
  }
}

/**
 * Send interview scheduled notification to candidate
 */
export async function sendInterviewScheduledEmail(fastify, { candidate, interviewer, job, scheduledDateTime, meetLink, organizationName, duration }) {
  try {
    if (!candidate?.email) {
      return;
    }

    const candidateName = `${candidate.firstName} ${candidate.lastName}`;
    const scheduledDateObj = new Date(scheduledDateTime);
    
    await sendEmailWithFallback({
      emailType: EMAIL_TYPES.INTERVIEW_SCHEDULED,
      recipientEmail: candidate.email,
      recipientName: candidateName,
      templateData: {
        candidateName,
        title: job.title,
        scheduledDate: scheduledDateObj.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
        scheduledTime: scheduledDateObj.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }),
        organization: organizationName,
        meetLink: meetLink || '',
        description: `Your interview with ${interviewer.firstName} ${interviewer.lastName} has been scheduled.`,
        position: job.title,
        jobTitle: job.title,
        duration: duration || 30,
        year: scheduledDateObj.getFullYear()
      },
      organizationId: job.organizationId,
      priority: PRIORITIES.HIGH
    });

  } catch (error) {
    logger.error('[EMAIL] Failed to send interview scheduled email:', error);
  }
}

export default {
  sendNoSlotsNotification,
  sendInterviewReminder,
  sendInterviewScheduledEmail
};
