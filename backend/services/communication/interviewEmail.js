/**
 * Interview Email Service
 * Uses centralized email queue
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from './emailQueue.js';
import crypto from 'crypto';

/**
 * Send interview invite email with slot selection
 */
export async function sendInterviewInviteEmail(email, slots, candidateId, organizationId = null) {
  const slotsWithTokens = slots.map((slot) => ({
    ...slot,
    token: crypto.randomUUID(),
  }));

  const appBaseUrl = process.env.APP_BASE_URL || 'https://hireflow.example.com';

  const slotsHtml = slotsWithTokens.map(slot => {
    const startDate = new Date(slot.start);
    const endDate = new Date(slot.end);
    const dateStr = startDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const startTime = startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const endTime = endDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
    const selectionLink = `${appBaseUrl}/api/interviews/select-slot?candidateId=${encodeURIComponent(candidateId)}&slotStart=${encodeURIComponent(slot.start)}&slotEnd=${encodeURIComponent(slot.end)}&token=${slot.token}`;
    return `<tr><td style="padding:8px;border:1px solid #ddd;">${dateStr}</td><td style="padding:8px;border:1px solid #ddd;">${startTime} - ${endTime}</td><td style="padding:8px;border:1px solid #ddd;"><a href="${selectionLink}" style="color:#4F46E5;text-decoration:none;">Select</a></td></tr>`;
  }).join('');

  const slotsTable = `<table style="border-collapse:collapse;width:100%;"><thead><tr><th style="padding:8px;border:1px solid #ddd;text-align:left;">Date</th><th style="padding:8px;border:1px solid #ddd;text-align:left;">Time</th><th style="padding:8px;border:1px solid #ddd;text-align:left;">Action</th></tr></thead><tbody>${slotsHtml}</tbody></table>`;

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.INTERVIEW_SCHEDULED,
    recipientEmail: email,
    templateData: {
      subject: 'Interview Slot Selection - hireflow.example.com',
      slots: slotsTable
    },
    organizationId,
    priority: PRIORITIES.MEDIUM
  });
}

/**
 * Send interview scheduled confirmation
 */
export async function sendInterviewScheduledEmail(email, candidateName, jobTitle, interviewDateTime, meetLink, organizationId = null) {
  const scheduledDate = new Date(interviewDateTime);
  
  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.INTERVIEW_SCHEDULED,
    recipientEmail: email,
    recipientName: candidateName,
    templateData: {
      candidateName,
      title: jobTitle,
      scheduledDate: scheduledDate.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
      scheduledTime: scheduledDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }),
      duration: 60,
      meetLink,
      description: ''
    },
    organizationId,
    priority: PRIORITIES.MEDIUM
  });
}

export default {
  sendInterviewInviteEmail,
  sendInterviewScheduledEmail
};
