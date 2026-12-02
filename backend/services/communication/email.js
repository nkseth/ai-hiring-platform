/**
 * General Email Functions
 * Uses centralized email queue via BullMQ
 */

import { sendEmail, sendCriticalEmail, sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from './emailQueue.js';

/**
 * Send reset password email
 */
export async function sendResetPasswordEmail(email, resetLink, organizationId = null) {
  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.PASSWORD_RESET,
    recipientEmail: email,
    templateData: {
      resetLink,
      userName: email
    },
    organizationId,
    priority: PRIORITIES.HIGH
  });
}

/**
 * Send email OTP
 */
export async function sendEmailOtp(email, otp, expiryMinutes = 10, organizationId = null) {
  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.EMAIL_OTP,
    recipientEmail: email,
    templateData: {
      otp,
      expiryMinutes
    },
    organizationId,
    priority: PRIORITIES.HIGH
  });
}

/**
 * Send mobile OTP (if needed)
 */
export async function sendMobileOtp(phone, otp, expiryMinutes = 10) {
  return { success: true, message: 'SMS not implemented' };
}

export const sendOtpSms = sendMobileOtp;

/**
 * Send password generated email
 */
export async function sendPasswordGeneratedEmail(email, userName, tempPassword, organizationId = null) {
  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.PASSWORD_GENERATED,
    recipientEmail: email,
    recipientName: userName,
    templateData: {
      firstName: userName,
      // pass all aliases so both legacy and handlebars templates resolve the password field
      password: tempPassword,
      newPassword: tempPassword,
      loginUrl: `${process.env.FRONTEND_URL || 'https://hireflow.example.com'}/login`
    },
    organizationId,
    priority: PRIORITIES.CRITICAL
  });
}

/**
 * Send user created email
 */
export async function sendUserCreatedEmail(email, userName, password, createdByAdmin = true, organizationId = null) {
  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.USER_CREATED,
    recipientEmail: email,
    recipientName: userName,
    templateData: {
      firstName: userName,
      email,
      password,
      createdByAdmin: createdByAdmin ? ' by an administrator' : '',
      loginUrl: `${process.env.FRONTEND_URL || 'https://hireflow.example.com'}/login`
    },
    organizationId,
    priority: PRIORITIES.MEDIUM
  });
}

/**
 * Send organization join email
 */
export async function sendOrganizationJoinEmail(email, organizationName, token, joinLink, organizationId = null, dashboardUrl = '') {
  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.ORGANIZATION_JOINED,
    recipientEmail: email,
    templateData: {
      organizationName,
      joinLink: joinLink || `${process.env.FRONTEND_URL || 'https://hireflow.example.com'}/join?token=${token}`,
      dashboardUrl
    },
    organizationId,
    priority: PRIORITIES.MEDIUM
  });
}

/**
 * Send interview candidate email
 */
export async function sendInterviewCandidateEmail(email, interviewDetails) {
  const {
    candidateName,
    title,
    description,
    scheduledDateTime,
    duration,
    meetLink,
    organization,
    timezone,
    organizationId
  } = interviewDetails;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    if (timezone) options.timeZone = timezone;
    return date.toLocaleDateString('en-US', options);
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const options = { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' };
    if (timezone) options.timeZone = timezone;
    return date.toLocaleTimeString('en-US', options);
  };

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.INTERVIEW_SCHEDULED,
    recipientEmail: email,
    recipientName: candidateName,
    templateData: {
      // camelCase keys — match UI template variable buttons
      candidateName,
      position: title,
      jobTitle: title,
      companyName: organization,
      interviewDate: formatDate(scheduledDateTime),
      interviewTime: formatTime(scheduledDateTime),
      interviewLink: meetLink,
      duration,
      description,
      // Legacy keys — backward compat with existing templates that use them
      title,
      organization,
      meetLink,
      scheduledDate: formatDate(scheduledDateTime),
      scheduledTime: formatTime(scheduledDateTime)
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

/**
 * Send interview participant email
 */
export async function sendInterviewParticipantEmail(email, interviewDetails) {
  const {
    candidateName,
    title,
    description,
    scheduledDateTime,
    duration,
    meetLink,
    organization,
    candidateEmail,
    timezone,
    organizationId
  } = interviewDetails;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    if (timezone) options.timeZone = timezone;
    return date.toLocaleDateString('en-US', options);
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const options = { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' };
    if (timezone) options.timeZone = timezone;
    return date.toLocaleTimeString('en-US', options);
  };

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.INTERVIEW_SCHEDULED,
    recipientEmail: email,
    templateData: {
      // camelCase keys — match UI template variable buttons
      candidateName,
      candidateEmail,
      position: title,
      jobTitle: title,
      companyName: organization,
      interviewDate: formatDate(scheduledDateTime),
      interviewTime: formatTime(scheduledDateTime),
      interviewLink: meetLink,
      duration,
      description,
      // Legacy keys — backward compat with existing templates that use them
      title,
      organization,
      meetLink,
      scheduledDate: formatDate(scheduledDateTime),
      scheduledTime: formatTime(scheduledDateTime)
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

/**
 * Send admin temp login email
 */
export async function sendAdminTempLoginEmail(email, firstName, otp) {
  return sendEmail({
    emailType: EMAIL_TYPES.EMAIL_OTP,
    recipientEmail: email,
    recipientName: firstName,
    subject: 'hireflow.example.com – Admin Account Access Request',
    htmlContent: `
      <div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto; border:1px solid #e8e8e8; border-radius:8px; overflow:hidden;">
        <div style="background:#2563eb; padding:28px 32px;">
          <h1 style="color:#ffffff; margin:0; font-size:22px; font-weight:600;">hireflow.example.com Support Access Request</h1>
        </div>
        <div style="padding:32px;">
          <p>Hello <strong>${firstName || 'there'}</strong>,</p>
          <p>A hireflow.example.com support administrator has requested temporary access to your account.</p>
          <div style="text-align:center; margin:24px 0;">
            <span style="font-weight:bold;font-size:32px; letter-spacing:4px; color:#2563eb;">${otp}</span>
          </div>
          <p style="color:#555;font-size:14px;">This code expires in 15 minutes. Share it only with our support team during an active session.</p>
          <p>If you did not request support, ignore this email — your account remains secure.</p>
        </div>
        <div style="background:#f8f9fa; padding:16px 32px; border-top:1px solid #e8e8e8;">
          <p style="color:#999;font-size:12px;margin:0;">&copy; ${new Date().getFullYear()} hireflow.example.com</p>
        </div>
      </div>
    `,
    textContent: `Hello ${firstName || 'there'},\n\nA hireflow.example.com support administrator has requested temporary access to your account.\n\nYour one-time access code is: ${otp}\n\nThis code expires in 15 minutes.\n\nIf you did not request support, ignore this email.`,
    priority: PRIORITIES.CRITICAL
  });
}

export default {
  sendResetPasswordEmail,
  sendEmailOtp,
  sendMobileOtp,
  sendOtpSms,
  sendPasswordGeneratedEmail,
  sendUserCreatedEmail,
  sendOrganizationJoinEmail,
  sendInterviewCandidateEmail,
  sendInterviewParticipantEmail,
  sendAdminTempLoginEmail,
};
