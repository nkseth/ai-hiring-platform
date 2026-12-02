/**
 * Interview Email Triggers
 * Uses centralized email queue
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from '../emailQueue.js';

export async function sendRescheduleCandidateEmail(email, interviewDetails) {
  const {
    candidateName,
    title,
    description,
    newScheduledDateTime,
    duration,
    meetLink,
    organization,
    organizationId
  } = interviewDetails;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short"
    });
  };

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.INTERVIEW_RESCHEDULED,
    recipientEmail: email,
    recipientName: candidateName,
    templateData: {
      candidateName,
      title,
      description,
      newDate: formatDate(newScheduledDateTime),
      newTime: formatTime(newScheduledDateTime),
      duration,
      meetLink,
      organization
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

export async function sendRescheduleParticipantEmail(email, interviewDetails) {
  const {
    participantName,
    candidateName,
    candidateEmail,
    title,
    newScheduledDateTime,
    duration,
    meetLink,
    organization,
    organizationId
  } = interviewDetails;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short"
    });
  };

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.INTERVIEW_RESCHEDULED,
    recipientEmail: email,
    recipientName: participantName,
    templateData: {
      candidateName,
      candidateEmail: candidateEmail || '',
      title,
      newDate: formatDate(newScheduledDateTime),
      newTime: formatTime(newScheduledDateTime),
      duration,
      meetLink,
      organization
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

/**
 * Send cancellation email to candidate
 */
export async function sendCancelCandidateEmail(email, interviewDetails) {
  const {
    candidateName,
    title,
    scheduledDateTime,
    reason,
    platform,
    organization,
    organizationId
  } = interviewDetails;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString || '';
    return date.toLocaleDateString("en-US", {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString || '';
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit", minute: "2-digit", timeZoneName: "short"
    });
  };

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.INTERVIEW_CANCELLED,
    recipientEmail: email,
    recipientName: candidateName,
    templateData: {
      candidateName,
      title,
      scheduledDate: formatDate(scheduledDateTime),
      scheduledTime: formatTime(scheduledDateTime),
      platform: platform || 'N/A',
      reason: reason ? `Reason: ${reason}` : '',
      organization: organization || 'The Hiring Team'
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

/**
 * Send cancellation email to participant/interviewer
 */
export async function sendCancelParticipantEmail(email, interviewDetails) {
  const {
    candidateName,
    title,
    scheduledDateTime,
    reason,
    platform,
    organization,
    organizationId
  } = interviewDetails;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString || '';
    return date.toLocaleDateString("en-US", {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString || '';
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit", minute: "2-digit", timeZoneName: "short"
    });
  };

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.INTERVIEW_CANCELLED,
    recipientEmail: email,
    templateData: {
      candidateName,
      title,
      scheduledDate: formatDate(scheduledDateTime),
      scheduledTime: formatTime(scheduledDateTime),
      platform: platform || 'N/A',
      reason: reason ? `Reason: ${reason}` : '',
      organization: organization || 'The Hiring Team'
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

export default {
  sendRescheduleCandidateEmail,
  sendRescheduleParticipantEmail,
  sendCancelCandidateEmail,
  sendCancelParticipantEmail
};
