/**
 * Handler: SEND_NOTIFICATION
 * Sends an email notification to a candidate using the email queue
 */

import { sendEmail, EMAIL_TYPES, PRIORITIES } from '../../../services/communication/emailQueue.js';

export async function handleSendNotification(candidate, config, bulkAction, context) {
  const { prisma } = context;
  const { subject, body } = config;

  if (!candidate.email) {
    throw new Error(`Candidate ${candidate.id} does not have an email address`);
  }

  if (!subject || !body) {
    throw new Error('Email subject and body are required');
  }

  // Fetch job title for template replacement
  const job = await prisma.jobs.findUnique({
    where: { id: bulkAction.jobId },
    select: { title: true },
  });

  // Escape HTML special characters in dynamic values to prevent XSS
  const escapeHtml = (str) => String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const candidateName = candidate.name || `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Candidate';
  const safeJobTitle = escapeHtml(job?.title || 'the position');
  const safeCandidateName = escapeHtml(candidateName);
  const safeEmail = escapeHtml(candidate.email);

  const resolvedBody = body
    .replace(/\{\{jobTitle\}\}/g, safeJobTitle)
    .replace(/\{\{candidateName\}\}/g, safeCandidateName)
    .replace(/\{\{email\}\}/g, safeEmail);

  const resolvedSubject = subject
    .replace(/\{\{jobTitle\}\}/g, job?.title || 'the position')
    .replace(/\{\{candidateName\}\}/g, candidateName);

  return sendEmail({
    emailType: EMAIL_TYPES.CUSTOM,
    recipientEmail: candidate.email,
    recipientName: candidateName,
    subject: resolvedSubject,
    htmlContent: resolvedBody,
    textContent: resolvedBody.replace(/<[^>]*>/g, ''),
    organizationId: bulkAction.organizationId,
    priority: PRIORITIES.MEDIUM
  });
}

export default { handleSendNotification };
