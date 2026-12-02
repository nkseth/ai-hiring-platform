/**
 * Unified Email Queue Service
 * Centralized service for all email operations via BullMQ
 * 
 * Usage:
 *   import { sendEmail, sendEmailWithTemplate } from './emailQueue.js';
 *   await sendEmail({ emailType: 'WELCOME', ... });
 */

import { addEmailToQueue, addBulkEmailsToQueue } from '../../scripts/queue/emailQueue.js';
import { renderTemplateContent, validateVariables, htmlToText, wrapWithBaseLayout } from './templateRenderer.js';
import { EMAIL_TYPE_CATEGORY_MAP, EMAIL_TEMPLATE_CATEGORIES } from './emailTemplateCategories.js';
import { isCategoryEnabled, isEmailTypeEnabled } from './emailSettingsService.js';
import DEFAULT_EMAIL_TEMPLATES from './defaultEmailTemplates.js';
import prisma from '../../lib/prisma.js';
import { getLogger } from '../logging/logger.js';
const logger = getLogger('communication', 'emailQueue');

const EMAIL_TYPES = {
  // Billing
  LOW_CREDIT: 'LOW_CREDIT',
  CREDIT_EXHAUSTED: 'CREDIT_EXHAUSTED',
  SUBSCRIPTION_EXPIRED: 'SUBSCRIPTION_EXPIRED',
  SUBSCRIPTION_RENEWED: 'SUBSCRIPTION_RENEWED',
  
  // Organization
  ORGANIZATION_VERIFIED: 'ORGANIZATION_VERIFIED',
  ORGANIZATION_CREATED: 'ORGANIZATION_CREATED',
  ORGANIZATION_JOINED: 'ORGANIZATION_JOINED',
  
  // User
  WELCOME: 'WELCOME',
  USER_CREATED: 'USER_CREATED',
  PASSWORD_GENERATED: 'PASSWORD_GENERATED',
  PASSWORD_RESET: 'PASSWORD_RESET',
  EMAIL_OTP: 'EMAIL_OTP',
  MOBILE_OTP: 'MOBILE_OTP',
  
  // Jobs
  JOB_POSTED: 'JOB_POSTED',
  JOB_CLOSED: 'JOB_CLOSED',
  JOB_DELETED: 'JOB_DELETED',
  APPLICATION_RECEIVED: 'APPLICATION_RECEIVED',
  
  // Interviews
  INTERVIEW_SCHEDULED: 'INTERVIEW_SCHEDULED',
  INTERVIEW_RESCHEDULED: 'INTERVIEW_RESCHEDULED',
  INTERVIEW_CANCELLED: 'INTERVIEW_CANCELLED',
  INTERVIEW_REMINDER: 'INTERVIEW_REMINDER',
  
  // Offers
  OFFER_SENT: 'OFFER_SENT',
  OFFER_ACCEPTED: 'OFFER_ACCEPTED',
  OFFER_DECLINED: 'OFFER_DECLINED',

  // Billing (additional)
  SUBSCRIPTION_EXPIRY_WARNING: 'SUBSCRIPTION_EXPIRY_WARNING',
  
  // Custom
  CUSTOM: 'CUSTOM'
};

const PRIORITIES = {
  CRITICAL: 1,    // OTP, password reset
  HIGH: 2,        // Billing alerts
  MEDIUM: 5,      // Job notifications
  LOW: 10         // General emails
};

/**
 * Render email template based on type
 */
function renderTemplate(emailType, data) {
  const templates = {
    LOW_CREDIT: {
      subject: `Low Credits Alert - ${data.organizationName || 'Your Organization'}`,
      getHtml: () => getLowCreditHtml(data),
      getText: () => getLowCreditText(data)
    },
    CREDIT_EXHAUSTED: {
      subject: `Credits Exhausted - ${data.organizationName || 'Your Organization'}`,
      getHtml: () => getCreditExhaustedHtml(data),
      getText: () => getCreditExhaustedText(data)
    },
    SUBSCRIPTION_EXPIRED: {
      subject: `Subscription Expired - ${data.organizationName || 'Your Organization'}`,
      getHtml: () => getSubscriptionExpiredHtml(data),
      getText: () => getSubscriptionExpiredText(data)
    },
    SUBSCRIPTION_RENEWED: {
      subject: `Subscription Renewed - ${data.organizationName || 'Your Organization'}`,
      getHtml: () => getSubscriptionRenewedHtml(data),
      getText: () => getSubscriptionRenewedText(data)
    },
    ORGANIZATION_VERIFIED: {
      subject: 'Organization Verified - Welcome!',
      getHtml: () => getOrgVerifiedHtml(data),
      getText: () => getOrgVerifiedText(data)
    },
    ORGANIZATION_CREATED: {
      subject: 'Organization Created Successfully',
      getHtml: () => getOrgCreatedHtml(data),
      getText: () => getOrgCreatedText(data)
    },
    ORGANIZATION_JOINED: {
      subject: `${data.organizationName || 'An organization'} has invited you to join hireflow.example.com`,
      getHtml: () => getOrgJoinedHtml(data),
      getText: () => getOrgJoinedText(data)
    },
    WELCOME: {
      subject: 'Welcome to hireflow.example.com!',
      getHtml: () => getWelcomeHtml(data),
      getText: () => getWelcomeText(data)
    },
    USER_CREATED: {
      subject: 'Your Account Has Been Created',
      getHtml: () => getUserCreatedHtml(data),
      getText: () => getUserCreatedText(data)
    },
    PASSWORD_RESET: {
      subject: 'Reset Your Password',
      getHtml: () => getPasswordResetHtml(data),
      getText: () => getPasswordResetText(data)
    },
    PASSWORD_GENERATED: {
      subject: 'Your Password Has Been Generated',
      getHtml: () => getPasswordGeneratedHtml(data),
      getText: () => getPasswordGeneratedText(data)
    },
    EMAIL_OTP: {
      subject: 'Your Verification Code',
      getHtml: () => getOtpHtml(data),
      getText: () => getOtpText(data)
    },
    JOB_POSTED: {
      subject: `Job Posted - ${data.jobTitle || 'New Job'}`,
      getHtml: () => getJobPostedHtml(data),
      getText: () => getJobPostedText(data)
    },
    JOB_CLOSED: {
      subject: `Job Closed - ${data.jobTitle || 'Job'}`,
      getHtml: () => getJobClosedHtml(data),
      getText: () => getJobClosedText(data)
    },
    JOB_DELETED: {
      subject: `Job Deleted - ${data.jobTitle || 'Job'}`,
      getHtml: () => getJobDeletedHtml(data),
      getText: () => getJobDeletedText(data)
    },
    INTERVIEW_SCHEDULED: {
      subject: 'Interview Scheduled',
      getHtml: () => getInterviewScheduledHtml(data),
      getText: () => getInterviewScheduledText(data)
    },
    INTERVIEW_RESCHEDULED: {
      subject: 'Interview Rescheduled',
      getHtml: () => getInterviewRescheduledHtml(data),
      getText: () => getInterviewRescheduledText(data)
    },
    OFFER_SENT: {
      subject: 'Job Offer Received',
      getHtml: () => getOfferSentHtml(data),
      getText: () => getOfferSentText(data)
    },
    CUSTOM: {
      subject: data.subject || 'Notification from hireflow.example.com',
      getHtml: () => data.htmlContent || '',
      getText: () => data.textContent || ''
    }
  };

  const template = templates[emailType] || templates.CUSTOM;
  return {
    subject: template.subject,
    htmlContent: template.getHtml(),
    textContent: template.getText()
  };
}

/**
 * Send email via queue
 */
export async function sendEmail({
  emailType,
  recipientEmail,
  recipientName,
  subject,
  htmlContent,
  textContent,
  templateData,
  organizationId,
  userId,
  scheduledFor = null,
  priority = PRIORITIES.MEDIUM
}) {
  if (!recipientEmail || !emailType) {
    throw new Error('recipientEmail and emailType are required');
  }

  // Render template if not provided
  if (!htmlContent && templateData) {
    // Try styled default templates first (consistent branding)
    const templateKey = EMAIL_TYPE_TO_TEMPLATE_KEY[emailType] || emailType;
    const defaultTmpl = DEFAULT_EMAIL_TEMPLATES[templateKey];

    if (defaultTmpl) {
      const vars = { year: new Date().getFullYear(), ...templateData };
      subject = renderTemplateContent(defaultTmpl.subject, vars);
      htmlContent = renderTemplateContent(defaultTmpl.htmlContent, vars);
      textContent = defaultTmpl.textContent
        ? renderTemplateContent(defaultTmpl.textContent, vars)
        : htmlToText(htmlContent);
    } else {
      // Fall back to legacy hardcoded templates
      const rendered = renderTemplate(emailType, templateData);
      subject = rendered.subject;
      htmlContent = rendered.htmlContent;
      textContent = rendered.textContent;
    }
  }

  // Add to BullMQ queue
  const result = await addEmailToQueue({
    emailType,
    recipientEmail,
    recipientName,
    subject,
    htmlContent,
    textContent,
    templateData,
    organizationId,
    userId,
    priority,
    scheduledFor
  });

  
  return {
    success: true,
    jobId: result.jobId,
    message: 'Email queued'
  };
}

/**
 * Send bulk emails
 */
export async function sendBulkEmails(emails) {
  const jobs = await addBulkEmailsToQueue(emails);
  return {
    success: true,
    count: jobs.count,
    message: `${jobs.count} emails queued`
  };
}

/**
 * Quick send with priority presets
 */
export const sendCriticalEmail = (params) => sendEmail({ ...params, priority: PRIORITIES.CRITICAL });
export const sendHighPriorityEmail = (params) => sendEmail({ ...params, priority: PRIORITIES.HIGH });
export const sendLowPriorityEmail = (params) => sendEmail({ ...params, priority: PRIORITIES.LOW });

// Template HTML generators
function getLowCreditHtml(d) {
  const { adminName, organizationName, serviceType, remainingCredits, totalCredits, upgradeUrl } = d;
  const usage = Math.round(((totalCredits - remainingCredits) / totalCredits) * 100);
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px;">
        <h2 style="color: #856404; margin: 0;">Low Credits Alert</h2>
      </div>
      <p>Hello <strong>${adminName}</strong>,</p>
      <p>Your organization <strong>${organizationName}</strong> is running low on credits for <strong>${serviceType}</strong>.</p>
      <div style="background: #f8f9fa; padding: 20px; margin: 20px 0;">
        <p>Remaining: <strong>${remainingCredits}</strong></p>
        <p>Total: <strong>${totalCredits}</strong></p>
        <p>Used: <strong>${usage}%</strong></p>
      </div>
      <a href="${upgradeUrl}" style="background: #2563eb; color: white; padding: 12px 26px; text-decoration: none; border-radius: 5px;">Purchase More Credits</a>
    </div>
  `;
}

function getLowCreditText(d) {
  return `Hello ${d.adminName},\n\nYour organization "${d.organizationName}" is low on ${d.serviceType} credits.\n\nRemaining: ${d.remainingCredits}\nTotal: ${d.totalCredits}\n\nUpgrade: ${d.upgradeUrl}`;
}

function getCreditExhaustedHtml(d) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <div style="background: #f8d7da; border-left: 4px solid #dc3545; padding: 15px;">
        <h2 style="color: #721c24; margin: 0;">Credits Exhausted</h2>
      </div>
      <p>Hello <strong>${d.adminName}</strong>,</p>
      <p>Your organization <strong>${d.organizationName}</strong> has exhausted all ${d.serviceType} credits.</p>
      <a href="${d.upgradeUrl}" style="background: #dc3545; color: white; padding: 12px 26px; text-decoration: none; border-radius: 5px;">Upgrade Now</a>
    </div>
  `;
}

function getCreditExhaustedText(d) {
  return `Hello ${d.adminName},\n\nYour organization has exhausted all ${d.serviceType} credits.\n\nUpgrade: ${d.upgradeUrl}`;
}

function getSubscriptionExpiredHtml(d) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h2>Subscription Expired</h2>
      <p>Hello <strong>${d.adminName}</strong>,</p>
      <p>Your subscription expired on <strong>${d.expiryDate}</strong>.</p>
      <a href="${d.upgradeUrl}" style="background: #dc3545; color: white; padding: 12px 26px;">Renew Now</a>
    </div>
  `;
}

function getSubscriptionExpiredText(d) {
  return `Hello ${d.adminName},\n\nYour subscription expired on ${d.expiryDate}.\n\nRenew: ${d.upgradeUrl}`;
}

function getSubscriptionRenewedHtml(d) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <div style="background: #d4edda; border-left: 4px solid #28a745; padding: 15px;">
        <h2 style="color: #155724; margin: 0;">Subscription Renewed!</h2>
      </div>
      <p>Hello <strong>${d.adminName}</strong>,</p>
      <p>Your subscription has been renewed.</p>
      <p>Plan: <strong>${d.planName}</strong></p>
      <p>Next Billing: <strong>${d.nextBillingDate}</strong></p>
    </div>
  `;
}

function getSubscriptionRenewedText(d) {
  return `Hello ${d.adminName},\n\nYour subscription has been renewed!\n\nPlan: ${d.planName}\nNext Billing: ${d.nextBillingDate}`;
}

function getOrgVerifiedHtml(d) {
  const name = d.adminName || d.userName;
  const dashUrl = d.dashboardLink || d.dashboardUrl;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Organization Verified!</h1>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Your organization <strong>${d.organizationName}</strong> has been verified.</p>
      <a href="${dashUrl}" style="background: #2563eb; color: white; padding: 12px 26px;">Go to Dashboard</a>
    </div>
  `;
}

function getOrgVerifiedText(d) {
  const name = d.adminName || d.userName;
  const dashUrl = d.dashboardLink || d.dashboardUrl;
  return `Hello ${name},\n\nYour organization "${d.organizationName}" has been verified!\n\nGo to: ${dashUrl}`;
}

function getOrgCreatedHtml(d) {
  const name = d.adminName || d.userName;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Organization Created</h1>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Your organization <strong>${d.organizationName}</strong> has been created successfully.</p>
    </div>
  `;
}

function getOrgCreatedText(d) {
  const name = d.adminName || d.userName;
  return `Hello ${name},\n\nYour organization "${d.organizationName}" has been created.`;
}

function getOrgJoinedHtml(d) {
  const { organizationName, joinLink } = d;
  return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #252525; max-width: 560px; margin: 0 auto;">
      <h2 style="color: #2563eb;">You're Invited to Join ${organizationName} on hireflow.example.com</h2>
      <p>Hello,</p>
      <p><b>${organizationName}</b> has invited you to collaborate on hireflow.example.com.</p>
      <p>
        <a href="${joinLink}" 
           style="background: #2563eb; color: #fff; padding: 12px 28px; border-radius: 4px; text-decoration: none; display: inline-block; font-weight: 600; margin: 24px 0; font-size: 16px;">
          Accept Invitation
        </a>
      </p>
      <p>Or copy and paste this link in your browser:</p>
      <p style="word-break: break-all;">
        <a href="${joinLink}" style="color: #2563eb;">${joinLink}</a>
      </p>
      <p>This invitation will expire in 24 hours.</p>
      <hr style="border: none; border-top: 1px solid #ececec; margin: 30px 0;">
      <p style="color: #999; font-size: 12px;">If you weren't expecting this invitation, you can ignore this email.<br>
      &copy; ${new Date().getFullYear()} hireflow.example.com</p>
    </div>
  `;
}

function getOrgJoinedText(d) {
  const { organizationName, joinLink } = d;
  return `Hello,

You have been invited to join ${organizationName} on hireflow.example.com.

Click the following link to accept the invitation: ${joinLink}

If you weren't expecting this invitation, you can safely ignore this email.

This invitation will expire in 24 hours.

Kind regards,
hireflow.example.com Team`;
}

function getWelcomeHtml(d) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Welcome to hireflow.example.com!</h1>
      <p>Hello <strong>${d.userName}</strong>,</p>
      <p>We're excited to have you on board!</p>
      <a href="${d.dashboardUrl}" style="background: #2563eb; color: white; padding: 12px 26px;">Get Started</a>
    </div>
  `;
}

function getWelcomeText(d) {
  return `Hello ${d.userName},\n\nWelcome to hireflow.example.com!\n\nGet started: ${d.dashboardUrl}`;
}

function getUserCreatedHtml(d) {
  const name = d.firstName || d.userName;
  const pwd = d.password || d.newPassword || d.tempPassword;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Account Created</h1>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Your account has been created.</p>
      <p>Email: <strong>${d.email}</strong></p>
      <p>Temporary Password: <strong>${pwd}</strong></p>
      <a href="${d.loginUrl}" style="background: #2563eb; color: white; padding: 12px 26px;">Login</a>
    </div>
  `;
}

function getUserCreatedText(d) {
  const name = d.firstName || d.userName;
  const pwd = d.password || d.newPassword || d.tempPassword;
  return `Hello ${name},\n\nYour account has been created.\n\nEmail: ${d.email}\nTemp Password: ${pwd}\n\nLogin: ${d.loginUrl}`;
}

function getPasswordGeneratedHtml(d) {
  const name = d.firstName || d.userName;
  const pwd = d.newPassword || d.password || d.tempPassword;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Password Generated</h1>
      <p>Hello <strong>${name}</strong>,</p>
      <p>A new password has been generated for your account.</p>
      <div style="background: #f8f9fa; padding: 20px; margin: 20px 0; text-align: center;">
        <p style="margin: 0 0 10px; font-weight: 600;">Your new password:</p>
        <div style="font-family: monospace; font-size: 18px; font-weight: bold; background: #fff; padding: 15px; border-radius: 4px; border: 1px solid #dee2e6; word-break: break-all;">${pwd}</div>
      </div>
      <p style="color: #555;">For your security, we recommend changing this password after your next login.</p>
      ${d.loginUrl ? `<a href="${d.loginUrl}" style="background: #2563eb; color: white; padding: 12px 26px; text-decoration: none; border-radius: 5px;">Login</a>` : ''}
    </div>
  `;
}

function getPasswordGeneratedText(d) {
  const name = d.firstName || d.userName;
  const pwd = d.newPassword || d.password || d.tempPassword;
  return `Hello ${name},\n\nA new password has been generated for your account.\n\nYour new password: ${pwd}\n\nFor your security, please change this password after your next login.${d.loginUrl ? `\n\nLogin: ${d.loginUrl}` : ''}`;
}

function getPasswordResetHtml(d) {
  const link = d.resetLink || d.resetUrl;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Reset Your Password</h1>
      <p>Hello <strong>${d.userName}</strong>,</p>
      <p>Click the button below to reset your password:</p>
      <a href="${link}" style="background: #2563eb; color: white; padding: 12px 26px;">Reset Password</a>
      <p style="margin-top: 20px; color: #666;">This link expires in 24 hours.</p>
    </div>
  `;
}

function getPasswordResetText(d) {
  const link = d.resetLink || d.resetUrl;
  return `Hello ${d.userName},\n\nReset your password: ${link}\n\nThis link expires in 24 hours.`;
}

function getOtpHtml(d) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Verification Code</h1>
      <p>Your verification code is:</p>
      <h2 style="letter-spacing: 5px; font-size: 32px;">${d.otp}</h2>
      <p>This code expires in <strong>${d.expiryMinutes || 10} minutes</strong>.</p>
    </div>
  `;
}

function getOtpText(d) {
  return `Your verification code is: ${d.otp}\n\nExpires in ${d.expiryMinutes || 10} minutes.`;
}

function getJobPostedHtml(d) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Job Posted Successfully</h1>
      <p>Hello <strong>${d.userName}</strong>,</p>
      <p>Your job <strong>${d.jobTitle}</strong> has been posted.</p>
      <p>Location: ${d.location}</p>
    </div>
  `;
}

function getJobPostedText(d) {
  return `Hello ${d.userName},\n\nYour job "${d.jobTitle}" has been posted.\n\nLocation: ${d.location}`;
}

function getJobClosedHtml(d) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Job Closed</h1>
      <p>Your job <strong>${d.jobTitle}</strong> has been closed.</p>
    </div>
  `;
}

function getJobClosedText(d) {
  return `Your job "${d.jobTitle}" has been closed.`;
}

function getJobDeletedHtml(d) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Job Deleted</h1>
      <p>Your job <strong>${d.jobTitle}</strong> has been deleted.</p>
    </div>
  `;
}

function getJobDeletedText(d) {
  return `Your job "${d.jobTitle}" has been deleted.`;
}

function getInterviewScheduledHtml(d) {
  const date = d.interviewDate || d.scheduledDate;
  const time = d.interviewTime || d.scheduledTime;
  const position = d.position || d.jobTitle || d.title;
  const link = d.interviewLink || d.meetLink;
  const company = d.companyName || d.organization;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Interview Scheduled</h1>
      <p>Hello <strong>${d.candidateName}</strong>,</p>
      <p>Your interview has been scheduled.</p>
      <p><strong>Position:</strong> ${position}</p>
      <p><strong>Date:</strong> ${date}</p>
      <p><strong>Time:</strong> ${time}</p>
      ${d.duration ? `<p><strong>Duration:</strong> ${d.duration} minutes</p>` : ''}
      ${link ? `<p><strong>Meeting Link:</strong> <a href="${link}">${link}</a></p>` : ''}
      ${company ? `<p><strong>Company:</strong> ${company}</p>` : ''}
    </div>
  `;
}

function getInterviewScheduledText(d) {
  const date = d.interviewDate || d.scheduledDate;
  const time = d.interviewTime || d.scheduledTime;
  const position = d.position || d.jobTitle || d.title;
  const link = d.interviewLink || d.meetLink;
  return `Hello ${d.candidateName},\n\nYour interview has been scheduled.\n\nPosition: ${position}\nDate: ${date}\nTime: ${time}${d.duration ? `\nDuration: ${d.duration} minutes` : ''}${link ? `\nMeeting Link: ${link}` : ''}`;
}

function getInterviewRescheduledHtml(d) {
  const link = d.interviewLink || d.meetLink;
  const position = d.position || d.jobTitle || d.title;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Interview Rescheduled</h1>
      ${d.candidateName ? `<p>Hello <strong>${d.candidateName}</strong>,</p>` : ''}
      <p>Your interview has been rescheduled.</p>
      ${position ? `<p><strong>Position:</strong> ${position}</p>` : ''}
      <p><strong>New Date:</strong> ${d.newDate}</p>
      <p><strong>New Time:</strong> ${d.newTime}</p>
      ${d.duration ? `<p><strong>Duration:</strong> ${d.duration} minutes</p>` : ''}
      ${link ? `<p><strong>Meeting Link:</strong> <a href="${link}">${link}</a></p>` : ''}
    </div>
  `;
}

function getInterviewRescheduledText(d) {
  const link = d.interviewLink || d.meetLink;
  const position = d.position || d.jobTitle || d.title;
  return `${d.candidateName ? `Hello ${d.candidateName},\n\n` : ''}Your interview has been rescheduled.${position ? `\n\nPosition: ${position}` : ''}\n\nNew Date: ${d.newDate}\nNew Time: ${d.newTime}${d.duration ? `\nDuration: ${d.duration} minutes` : ''}${link ? `\nMeeting Link: ${link}` : ''}`;
}

function getOfferSentHtml(d) {
  const position = d.jobTitle || d.position;
  const company = d.organization || d.companyName;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto;">
      <h1>Job Offer Received</h1>
      <p>Congratulations <strong>${d.candidateName}</strong>!</p>
      <p>You have received a job offer for the position of <strong>${position}</strong>.</p>
      <p><strong>Company:</strong> ${company}</p>
      ${d.salary ? `<p><strong>Salary:</strong> ${d.salary}</p>` : ''}
      ${d.joiningDate ? `<p><strong>Start Date:</strong> ${d.joiningDate}</p>` : ''}
      ${d.offerUrl ? `<a href="${d.offerUrl}" style="background: #28a745; color: white; padding: 12px 26px; text-decoration: none;">View Offer</a>` : ''}
    </div>
  `;
}

function getOfferSentText(d) {
  const position = d.jobTitle || d.position;
  const company = d.organization || d.companyName;
  return `Congratulations ${d.candidateName}!\n\nYou've received a job offer for ${position} at ${company}.${d.salary ? `\n\nSalary: ${d.salary}` : ''}${d.joiningDate ? `\nStart Date: ${d.joiningDate}` : ''}${d.offerUrl ? `\n\nView your offer: ${d.offerUrl}` : ''}`;
}

// Named exports for convenience
export { EMAIL_TYPES, PRIORITIES };

/**
 * Get template with fallback logic
 * Priority:
 * 1. If templateId provided → use that specific template
 * 2. If emailType provided:
 *    a. Org template matching emailType + isDefault
 *    b. Any org template matching emailType (most recent)
 * 3. If category provided:
 *    c. Org's default template for category (isDefault: true)
 *    d. Any org template for category (most recent)
 * 4. Global templates:
 *    e. Global template matching emailType + isDefault
 *    f. Any global template matching emailType
 *    g. Global default template for category
 *    h. Any global template for category
 *    i. Return null (caller will use defaultEmailTemplates.js)
 */
export async function getTemplateWithFallback(organizationId, templateIdOrCategory, emailType = null) {
  if (!templateIdOrCategory && !emailType) {
    return null;
  }

  const isNumeric = templateIdOrCategory && !isNaN(templateIdOrCategory);
  
  if (isNumeric) {
    const template = await prisma.emailTemplate.findFirst({
      where: {
        id: templateIdOrCategory,
        OR: [
          { organizationId },
          { isGlobal: true }
        ]
      }
    });

    if (!template) {
      throw new Error('Template not found');
    }
    
    return template;
  }

  const category = templateIdOrCategory;

  // --- Email-type-specific lookups (org level) ---
  if (emailType) {
    // Step a: Org template matching emailType + isDefault
    let template = await prisma.emailTemplate.findFirst({
      where: { organizationId, emailType, isDefault: true }
    });
    if (template) return template;

    // Step b: Any org template matching emailType (most recent)
    template = await prisma.emailTemplate.findFirst({
      where: { organizationId, emailType },
      orderBy: { createdAt: 'desc' }
    });
    if (template) return template;
  }

  // --- Category-level lookups (org level) ---
  if (category) {
    // Step c: Org default template for category
    let template = await prisma.emailTemplate.findFirst({
      where: { organizationId, category, isDefault: true }
    });
    if (template) return template;

    // Step d: Any org template for category
    template = await prisma.emailTemplate.findFirst({
      where: { organizationId, category },
      orderBy: { createdAt: 'desc' }
    });
    if (template) return template;
  }

  // --- Global email-type-specific lookups ---
  if (emailType) {
    // Step e: Global template matching emailType + isDefault
    let template = await prisma.emailTemplate.findFirst({
      where: { isGlobal: true, emailType, isDefault: true }
    });
    if (template) return template;

    // Step f: Any global template matching emailType
    template = await prisma.emailTemplate.findFirst({
      where: { isGlobal: true, emailType },
      orderBy: { createdAt: 'desc' }
    });
    if (template) return template;
  }

  // --- Global category-level lookups ---
  if (category) {
    // Step g: Global default template for category
    let template = await prisma.emailTemplate.findFirst({
      where: { isGlobal: true, category, isDefault: true }
    });
    if (template) return template;

    // Step h: Any global template for category
    template = await prisma.emailTemplate.findFirst({
      where: { isGlobal: true, category },
      orderBy: { createdAt: 'desc' }
    });
    if (template) return template;
  }

  return null;
}

/**
 * Map email types to default template keys
 */
const EMAIL_TYPE_TO_TEMPLATE_KEY = {
  'RESET_PASSWORD': 'RESET_PASSWORD',
  'PASSWORD_RESET': 'RESET_PASSWORD',
  'EMAIL_OTP': 'EMAIL_OTP',
  'ORGANIZATION_JOIN': 'ORGANIZATION_JOIN',
  'ORGANIZATION_JOINED': 'ORGANIZATION_JOIN',
  'INTERVIEW_SCHEDULED': 'INTERVIEW_CANDIDATE',
  'INTERVIEW_CANDIDATE': 'INTERVIEW_CANDIDATE',
  'INTERVIEW_PARTICIPANT': 'INTERVIEW_PARTICIPANT',
  'INTERVIEW_RESCHEDULED': 'INTERVIEW_RESCHEDULE_CANDIDATE',
  'INTERVIEW_RESCHEDULE_CANDIDATE': 'INTERVIEW_RESCHEDULE_CANDIDATE',
  'INTERVIEW_RESCHEDULE_PARTICIPANT': 'INTERVIEW_RESCHEDULE_PARTICIPANT',
  'INTERVIEW_CANCELLED': 'INTERVIEW_CANCELLED',
  'INTERVIEW_REMINDER': 'INTERVIEW_REMINDER',
  'OFFER_SENT': 'OFFER_LETTER',
  'OFFER_ACCEPTED': 'OFFER_ACCEPTED',
  'OFFER_DECLINED': 'OFFER_DECLINED',
  'JOB_POSTED': 'JOB_POSTED',
  'JOB_CLOSED': 'JOB_CLOSURE',
  'JOB_DELETED': 'JOB_DELETION',
  'USER_CREATED': 'USER_CREATED',
  'PASSWORD_GENERATED': 'PASSWORD_GENERATED',
  'WELCOME': 'WELCOME',
  'LOW_CREDIT': 'LOW_CREDIT_WARNING',
  'LOW_CREDIT_WARNING': 'LOW_CREDIT_WARNING',
  'CREDIT_EXHAUSTED': 'CREDIT_EXHAUSTED',
  'SUBSCRIPTION_EXPIRED': 'SUBSCRIPTION_EXPIRED',
  'SUBSCRIPTION_EXPIRY_WARNING': 'SUBSCRIPTION_EXPIRY_WARNING',
  'SUBSCRIPTION_RENEWED': 'SUBSCRIPTION_RENEWED',
  'ORGANIZATION_VERIFIED': 'ORG_VERIFICATION_SUCCESS',
  'ORGANIZATION_CREATED': 'ORG_CREATION_VERIFICATION',
  'APPLICATION_RECEIVED': 'APPLICATION_RECEIVED',
  'APPLICATION_REJECTED': 'APPLICATION_REJECTED',
  'SCREENING_SCHEDULED': 'SCREENING_SCHEDULED',
  'SCREENING_RESCHEDULED': 'SCREENING_RESCHEDULED',
  'SCREENING_CANCELLED': 'SCREENING_CANCELLED',
  'SCREENING_COMPLETED': 'SCREENING_COMPLETED',
  'ASSESSMENT_INVITATION': 'ASSESSMENT_INVITATION',
  'ASSESSMENT_REMINDER': 'ASSESSMENT_REMINDER',
  'ASSESSMENT_COMPLETED': 'ASSESSMENT_COMPLETED'
};

/**
 * Get default template from defaultEmailTemplates.js as final fallback
 */
export function getDefaultTemplateByKey(templateKey) {
  return DEFAULT_EMAIL_TEMPLATES[templateKey] || null;
}
/**
 * Get default template key for an email type
 */
export function getDefaultTemplateKeyForEmailType(emailType) {
  return EMAIL_TYPE_TO_TEMPLATE_KEY[emailType] || null;
}

/**
 * Send email using organization's custom template
 * Uses full fallback chain: org default → org any → global default → global any → defaultEmailTemplates.js
 */
export async function sendTemplatedEmail({
  recipientEmail,
  recipientName,
  templateId,
  category,
  emailType,
  variables,
  organizationId,
  userId,
  scheduledFor = null,
  priority = PRIORITIES.MEDIUM,
  useFullFallback = true
}) {
  if (!recipientEmail) {
    throw new Error('recipientEmail is required');
  }

  if (!templateId && !category && !emailType) {
    throw new Error('templateId, category, or emailType is required');
  }

  let template = null;
  let templateSource = 'database';

  if (templateId) {
    template = await getTemplateWithFallback(organizationId, templateId);
    if (!template) {
      throw new Error('Template not found');
    }
  } else if (useFullFallback) {
    const result = await getTemplateWithFullFallback(organizationId, category, emailType);
    template = result ? { 
      id: result.id, 
      name: result.name, 
      subject: result.subject, 
      htmlContent: result.htmlContent, 
      textContent: result.textContent, 
      allowedVars: result.allowedVars,
      category: result.category
    } : null;
    templateSource = result?.source || 'none';
  } else {
    template = await getTemplateWithFallback(organizationId, category);
    if (!template) {
      throw new Error('Template not found');
    }
  }

  if (!template) {
    throw new Error('Template not found');
  }

  const validation = validateVariables(template.allowedVars, variables);
  if (!validation.valid) {
    // Log missing vars as warning but don't throw — many callers pass a superset
    // of variables and some optional vars may be absent. The template renderer
    // leaves unreplaced {{placeholders}} as-is, which is acceptable.
    logger.warn(`[EMAIL] Template "${template.name}" missing variables: ${validation.missingVars.join(', ')}`);
  }

  const subject = renderTemplateContent(template.subject, variables);
  let htmlContent = renderTemplateContent(template.htmlContent, variables);
  const textContent = template.textContent 
    ? renderTemplateContent(template.textContent, variables)
    : htmlToText(htmlContent);

  // Wrap DB-sourced templates in base layout (hardcoded defaults already have full HTML)
  if (templateSource === 'database') {
    htmlContent = wrapWithBaseLayout(htmlContent, {
      organizationName: variables.organizationName || variables.organization || variables.companyName || '',
      year: variables.year || new Date().getFullYear()
    });
  }

  const result = await addEmailToQueue({
    emailType: 'CUSTOM',
    recipientEmail,
    recipientName,
    subject,
    htmlContent,
    textContent,
    templateData: null,
    organizationId,
    userId,
    priority,
    scheduledFor
  });

  return {
    success: true,
    jobId: result.jobId,
    message: 'Templated email queued',
    templateSource,
    templateName: template.name
  };
}

/**
 * Get template with full fallback chain including defaultEmailTemplates.js
 * Priority:
 * 1. DB lookup via getTemplateWithFallback (emailType → category → global)
 * 2. Hardcoded default from defaultEmailTemplates.js (if emailType provided)
 */
export async function getTemplateWithFullFallback(organizationId, templateIdOrCategory, emailType) {
  const dbTemplate = await getTemplateWithFallback(organizationId, templateIdOrCategory, emailType);
  
  if (dbTemplate) {
    return { ...dbTemplate, source: 'database' };
  }

  if (emailType) {
    const templateKey = getDefaultTemplateKeyForEmailType(emailType);
    if (templateKey) {
      const defaultTemplate = getDefaultTemplateByKey(templateKey);
      if (defaultTemplate) {
        return { ...defaultTemplate, source: 'default', id: templateKey };
      }
    }
  }

  return null;
}

/**
 * Send email with template fallback support
 * This is the recommended function for sending emails as it:
 * 1. Checks for organization custom templates (with default priority)
 * 2. Falls back to global admin templates
 * 3. Falls back to defaultEmailTemplates.js
 * 
 * @param {Object} params - Email parameters
 * @param {string} params.emailType - Email type (e.g., 'OFFER_SENT', 'INTERVIEW_SCHEDULED')
 * @param {string} params.recipientEmail - Recipient email
 * @param {string} params.recipientName - Recipient name
 * @param {Object} params.templateData - Template variables
 * @param {number} params.organizationId - Organization ID
 * @param {number} params.userId - User ID who triggered the email
 * @param {string} params.priority - Priority level
 * @param {Date} params.scheduledFor - Schedule email for later
 */
export async function sendEmailWithFallback({
  emailType,
  recipientEmail,
  recipientName,
  templateData,
  organizationId,
  userId,
  priority = PRIORITIES.MEDIUM,
  scheduledFor = null
}) {
  if (!emailType) {
    throw new Error('emailType is required');
  }

  if (!organizationId) {
    logger.warn('[EMAIL] No organizationId provided, falling back to legacy sendEmail');
    return sendEmail({
      emailType,
      recipientEmail,
      recipientName,
      templateData,
      organizationId,
      userId,
      priority,
      scheduledFor
    });
  }

  const category = EMAIL_TYPE_CATEGORY_MAP[emailType];
  
  if (!category) {
    logger.warn(`[EMAIL] No category mapping for emailType: ${emailType}, using legacy sendEmail`);
    return sendEmail({
      emailType,
      recipientEmail,
      recipientName,
      templateData,
      organizationId,
      userId,
      priority,
      scheduledFor
    });
  }

  // Check if this email category is enabled for the organization
  const categoryEnabled = await isCategoryEnabled(organizationId, category);
  if (!categoryEnabled) {
    logger.info(`[EMAIL] Category "${category}" disabled for org ${organizationId}, falling back to default templates for ${emailType}`);
    return sendEmail({
      emailType,
      recipientEmail,
      recipientName,
      templateData: {
        ...templateData,
        organizationName: templateData?.organizationName || templateData?.companyName || 'Your Organization'
      },
      organizationId,
      userId,
      priority,
      scheduledFor
    });
  }

  // Check if this specific email type is enabled
  const typeEnabled = await isEmailTypeEnabled(organizationId, emailType);
  if (!typeEnabled) {
    logger.info(`[EMAIL] Email type "${emailType}" disabled for org ${organizationId}, falling back to default templates`);
    return sendEmail({
      emailType,
      recipientEmail,
      recipientName,
      templateData: {
        ...templateData,
        organizationName: templateData?.organizationName || templateData?.companyName || 'Your Organization'
      },
      organizationId,
      userId,
      priority,
      scheduledFor
    });
  }

  const year = new Date().getFullYear();
  const variables = {
    ...templateData,
    year
  };

  try {
    const result = await sendTemplatedEmail({
      emailType,
      category,
      variables,
      organizationId,
      userId,
      recipientEmail,
      recipientName,
      priority,
      scheduledFor,
      useFullFallback: true
    });

    return result;
  } catch (error) {
    logger.error(`[EMAIL] Failed to send with fallback for ${emailType}:`, error.message);
    logger.warn(`[EMAIL] Falling back to legacy sendEmail`);
    
    return sendEmail({
      emailType,
      recipientEmail,
      recipientName,
      templateData: {
        ...templateData,
        organizationName: templateData.organizationName || templateData.companyName || 'Your Organization'
      },
      organizationId,
      userId,
      priority,
      scheduledFor
    });
  }
}

export default {
  sendEmail,
  sendBulkEmails,
  sendCriticalEmail,
  sendHighPriorityEmail,
  sendLowPriorityEmail,
  sendTemplatedEmail,
  sendEmailWithFallback,
  getTemplateWithFallback,
  getTemplateWithFullFallback,
  getDefaultTemplateByKey,
  getDefaultTemplateKeyForEmailType,
  EMAIL_TYPES,
  PRIORITIES,
  EMAIL_TEMPLATE_CATEGORIES,
  EMAIL_TYPE_CATEGORY_MAP
};
