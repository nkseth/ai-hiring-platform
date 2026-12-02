export const EMAIL_TEMPLATE_CATEGORIES = {
  AUTHENTICATION: 'authentication',
  ORGANIZATION: 'organization',
  INTERVIEW: 'interview',
  OFFER: 'offer',
  JOB: 'job',
  BILLING: 'billing',
  NOTIFICATION: 'notification',
  SCREENING: 'screening',
  ASSESSMENT: 'assessment',
  APPLICATION: 'application',
  ONBOARDING: 'onboarding'
};

export const EMAIL_TEMPLATE_CATEGORY_LABELS = {
  [EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION]: 'Authentication',
  [EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION]: 'Organization',
  [EMAIL_TEMPLATE_CATEGORIES.INTERVIEW]: 'Interview',
  [EMAIL_TEMPLATE_CATEGORIES.OFFER]: 'Offer',
  [EMAIL_TEMPLATE_CATEGORIES.JOB]: 'Job',
  [EMAIL_TEMPLATE_CATEGORIES.BILLING]: 'Billing',
  [EMAIL_TEMPLATE_CATEGORIES.NOTIFICATION]: 'Notification',
  [EMAIL_TEMPLATE_CATEGORIES.SCREENING]: 'Screening',
  [EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT]: 'Assessment',
  [EMAIL_TEMPLATE_CATEGORIES.APPLICATION]: 'Application',
  [EMAIL_TEMPLATE_CATEGORIES.ONBOARDING]: 'Onboarding'
};

export const EMAIL_TYPE_CATEGORY_MAP = {
  RESET_PASSWORD: EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION,
  PASSWORD_RESET: EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION,
  EMAIL_OTP: EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION,
  USER_CREATED: EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION,
  PASSWORD_GENERATED: EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION,
  WELCOME: EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION,

  ORGANIZATION_JOIN: EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION,
  ORGANIZATION_JOINED: EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION,
  ORGANIZATION_VERIFIED: EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION,
  ORGANIZATION_CREATED: EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION,
  ORG_VERIFICATION_SUCCESS: EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION,
  ORG_CREATION_VERIFICATION: EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION,

  INTERVIEW_SCHEDULED: EMAIL_TEMPLATE_CATEGORIES.INTERVIEW,
  INTERVIEW_CANDIDATE: EMAIL_TEMPLATE_CATEGORIES.INTERVIEW,
  INTERVIEW_PARTICIPANT: EMAIL_TEMPLATE_CATEGORIES.INTERVIEW,
  INTERVIEW_RESCHEDULED: EMAIL_TEMPLATE_CATEGORIES.INTERVIEW,
  INTERVIEW_RESCHEDULE_CANDIDATE: EMAIL_TEMPLATE_CATEGORIES.INTERVIEW,
  INTERVIEW_RESCHEDULE_PARTICIPANT: EMAIL_TEMPLATE_CATEGORIES.INTERVIEW,
  INTERVIEW_CANCELLED: EMAIL_TEMPLATE_CATEGORIES.INTERVIEW,
  INTERVIEW_REMINDER: EMAIL_TEMPLATE_CATEGORIES.INTERVIEW,

  OFFER_SENT: EMAIL_TEMPLATE_CATEGORIES.OFFER,
  OFFER_LETTER: EMAIL_TEMPLATE_CATEGORIES.OFFER,
  OFFER_ACCEPTED: EMAIL_TEMPLATE_CATEGORIES.OFFER,
  OFFER_DECLINED: EMAIL_TEMPLATE_CATEGORIES.OFFER,

  JOB_POSTED: EMAIL_TEMPLATE_CATEGORIES.JOB,
  JOB_CLOSED: EMAIL_TEMPLATE_CATEGORIES.JOB,
  JOB_CLOSURE: EMAIL_TEMPLATE_CATEGORIES.JOB,
  JOB_DELETED: EMAIL_TEMPLATE_CATEGORIES.JOB,
  JOB_DELETION: EMAIL_TEMPLATE_CATEGORIES.JOB,

  LOW_CREDIT: EMAIL_TEMPLATE_CATEGORIES.BILLING,
  LOW_CREDIT_WARNING: EMAIL_TEMPLATE_CATEGORIES.BILLING,
  CREDIT_EXHAUSTED: EMAIL_TEMPLATE_CATEGORIES.BILLING,
  SUBSCRIPTION_EXPIRY_WARNING: EMAIL_TEMPLATE_CATEGORIES.BILLING,
  SUBSCRIPTION_EXPIRED: EMAIL_TEMPLATE_CATEGORIES.BILLING,
  SUBSCRIPTION_RENEWED: EMAIL_TEMPLATE_CATEGORIES.BILLING,

  SCREENING_SCHEDULED: EMAIL_TEMPLATE_CATEGORIES.SCREENING,
  SCREENING_RESCHEDULED: EMAIL_TEMPLATE_CATEGORIES.SCREENING,
  SCREENING_CANCELLED: EMAIL_TEMPLATE_CATEGORIES.SCREENING,
  SCREENING_COMPLETED: EMAIL_TEMPLATE_CATEGORIES.SCREENING,

  ASSESSMENT_INVITATION: EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT,
  ASSESSMENT_REMINDER: EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT,
  ASSESSMENT_COMPLETED: EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT,

  APPLICATION_RECEIVED: EMAIL_TEMPLATE_CATEGORIES.APPLICATION,
  APPLICATION_REJECTED: EMAIL_TEMPLATE_CATEGORIES.APPLICATION
};

export const EMAIL_CATEGORY_TYPES = {
  [EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION]: [
    'RESET_PASSWORD',
    'EMAIL_OTP',
    'USER_CREATED',
    'PASSWORD_GENERATED',
    'WELCOME'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION]: [
    'ORGANIZATION_JOIN'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.INTERVIEW]: [
    'INTERVIEW_SCHEDULED',
    'INTERVIEW_CANDIDATE',
    'INTERVIEW_PARTICIPANT',
    'INTERVIEW_RESCHEDULED',
    'INTERVIEW_RESCHEDULE_CANDIDATE',
    'INTERVIEW_RESCHEDULE_PARTICIPANT',
    'INTERVIEW_CANCELLED',
    'INTERVIEW_REMINDER'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.OFFER]: [
    'OFFER_SENT',
    'OFFER_ACCEPTED',
    'OFFER_DECLINED'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.JOB]: [
    'JOB_POSTED',
    'JOB_CLOSED',
    'JOB_DELETED'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.BILLING]: [
    'LOW_CREDIT_WARNING',
    'CREDIT_EXHAUSTED',
    'SUBSCRIPTION_EXPIRY_WARNING',
    'SUBSCRIPTION_EXPIRED'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.SCREENING]: [
    'SCREENING_SCHEDULED',
    'SCREENING_RESCHEDULED',
    'SCREENING_CANCELLED'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT]: [
    'ASSESSMENT_INVITATION',
    'ASSESSMENT_REMINDER'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.APPLICATION]: [
    'APPLICATION_RECEIVED',
    'APPLICATION_REJECTED'
  ],
  [EMAIL_TEMPLATE_CATEGORIES.ONBOARDING]: [],
  [EMAIL_TEMPLATE_CATEGORIES.NOTIFICATION]: []
};

/**
 * Categories that can never be disabled — critical system emails
 */
export const ALWAYS_ENABLED_CATEGORIES = [
  EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION,
  EMAIL_TEMPLATE_CATEGORIES.BILLING
];

/**
 * Human-readable descriptions for each email category (used in UI)
 */
export const EMAIL_CATEGORY_DESCRIPTIONS = {
  [EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION]: 'Password resets, OTPs, account creation, and login-related emails',
  [EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION]: 'Organization invitations, verification, and creation notifications',
  [EMAIL_TEMPLATE_CATEGORIES.INTERVIEW]: 'Interview scheduling, rescheduling, reminders, and cancellation emails',
  [EMAIL_TEMPLATE_CATEGORIES.OFFER]: 'Job offer letters, acceptance, and decline notifications',
  [EMAIL_TEMPLATE_CATEGORIES.JOB]: 'Job posting, closure, and deletion notifications',
  [EMAIL_TEMPLATE_CATEGORIES.BILLING]: 'Credit alerts, subscription warnings, and payment notifications',
  [EMAIL_TEMPLATE_CATEGORIES.NOTIFICATION]: 'General system notifications and alerts',
  [EMAIL_TEMPLATE_CATEGORIES.SCREENING]: 'Screening call scheduling, rescheduling, and status updates',
  [EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT]: 'Assessment invitations, reminders, and completion notifications',
  [EMAIL_TEMPLATE_CATEGORIES.APPLICATION]: 'Application received and rejection notifications',
  [EMAIL_TEMPLATE_CATEGORIES.ONBOARDING]: 'Employee onboarding welcome and setup emails'
};

/**
 * Human-readable labels for each email type
 */
export const EMAIL_TYPE_LABELS = {
  // Authentication
  RESET_PASSWORD: 'Password Reset',
  PASSWORD_RESET: 'Password Reset',
  EMAIL_OTP: 'Email OTP Verification',
  USER_CREATED: 'User Created',
  PASSWORD_GENERATED: 'Password Generated',
  WELCOME: 'Welcome',

  // Organization
  ORGANIZATION_JOIN: 'Organization Invitation',
  ORGANIZATION_JOINED: 'Organization Joined',
  ORGANIZATION_VERIFIED: 'Organization Verified',
  ORGANIZATION_CREATED: 'Organization Created',
  ORG_VERIFICATION_SUCCESS: 'Verification Success',
  ORG_CREATION_VERIFICATION: 'Creation Verification',

  // Interview
  INTERVIEW_SCHEDULED: 'Interview Scheduled',
  INTERVIEW_CANDIDATE: 'Interview — Candidate Notification',
  INTERVIEW_PARTICIPANT: 'Interview — Participant Notification',
  INTERVIEW_RESCHEDULED: 'Interview Rescheduled',
  INTERVIEW_RESCHEDULE_CANDIDATE: 'Reschedule — Candidate Notification',
  INTERVIEW_RESCHEDULE_PARTICIPANT: 'Reschedule — Participant Notification',
  INTERVIEW_CANCELLED: 'Interview Cancelled',
  INTERVIEW_REMINDER: 'Interview Reminder',

  // Offer
  OFFER_SENT: 'Offer Sent',
  OFFER_LETTER: 'Offer Letter',
  OFFER_ACCEPTED: 'Offer Accepted',
  OFFER_DECLINED: 'Offer Declined',

  // Job
  JOB_POSTED: 'Job Posted',
  JOB_CLOSED: 'Job Closed',
  JOB_CLOSURE: 'Job Closure',
  JOB_DELETED: 'Job Deleted',
  JOB_DELETION: 'Job Deletion',

  // Billing
  LOW_CREDIT: 'Low Credit Alert',
  LOW_CREDIT_WARNING: 'Low Credit Warning',
  CREDIT_EXHAUSTED: 'Credits Exhausted',
  SUBSCRIPTION_EXPIRY_WARNING: 'Subscription Expiry Warning',
  SUBSCRIPTION_EXPIRED: 'Subscription Expired',
  SUBSCRIPTION_RENEWED: 'Subscription Renewed',

  // Screening
  SCREENING_SCHEDULED: 'Screening Scheduled',
  SCREENING_RESCHEDULED: 'Screening Rescheduled',
  SCREENING_CANCELLED: 'Screening Cancelled',
  SCREENING_COMPLETED: 'Screening Completed',

  // Assessment
  ASSESSMENT_INVITATION: 'Assessment Invitation',
  ASSESSMENT_REMINDER: 'Assessment Reminder',
  ASSESSMENT_COMPLETED: 'Assessment Completed',

  // Application
  APPLICATION_RECEIVED: 'Application Received',
  APPLICATION_REJECTED: 'Application Rejected'
};

/**
 * Template variables available for each category
 * Each variable has: name (display), variable (template placeholder), description (tooltip)
 */
export const CATEGORY_VARIABLES = {
  [EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION]: [
    { name: 'Reset Link', variable: 'resetLink', description: 'Password reset URL' },
    { name: 'OTP', variable: 'otp', description: 'One-time verification code' },
    { name: 'Expiry Minutes', variable: 'expiryMinutes', description: 'OTP expiry duration in minutes' },
    { name: 'First Name', variable: 'firstName', description: "User's first name" },
    { name: 'Email', variable: 'email', description: "User's email address" },
    { name: 'Password', variable: 'password', description: 'Temporary password' },
    { name: 'New Password', variable: 'newPassword', description: 'Generated new password' },
    { name: 'Login URL', variable: 'loginUrl', description: 'Application login page URL' },
    { name: 'User Name', variable: 'userName', description: "User's display name" },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION]: [
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Join Link', variable: 'joinLink', description: 'Organization invitation link' },
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'User Name', variable: 'userName', description: "Invited user's name" },
    { name: 'Dashboard URL', variable: 'dashboardUrl', description: 'Dashboard link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.INTERVIEW]: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Interview date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Interview time' },
    { name: 'Duration', variable: 'duration', description: 'Interview duration in minutes' },
    { name: 'Meeting Link', variable: 'meetLink', description: 'Video meeting link' },
    { name: 'Description', variable: 'description', description: 'Interview description or notes' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'New Date', variable: 'newDate', description: 'Rescheduled date' },
    { name: 'New Time', variable: 'newTime', description: 'Rescheduled time' },
    { name: 'Candidate Email', variable: 'candidateEmail', description: "Candidate's email" },
    { name: 'Position', variable: 'position', description: 'Job position title' },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job title' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.OFFER]: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Job Description', variable: 'jobDescription', description: 'Job description text' },
    { name: 'Job Location', variable: 'jobLocation', description: 'Job location' },
    { name: 'Job Type', variable: 'jobType', description: 'Employment type (full-time, etc.)' },
    { name: 'Salary', variable: 'salary', description: 'Salary or CTC details' },
    { name: 'Joining Date', variable: 'joiningDate', description: 'Expected start date' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Offer Expiry Date', variable: 'offerExpiryDate', description: 'Offer validity deadline' },
    { name: 'Additional Benefits', variable: 'additionalBenefits', description: 'Benefits and perks' },
    { name: 'Contact Person', variable: 'contactPerson', description: 'HR contact name' },
    { name: 'Contact Email', variable: 'contactEmail', description: 'HR contact email' },
    { name: 'Offer URL', variable: 'offerUrl', description: 'Link to view the offer' },
    { name: 'Company Name', variable: 'companyName', description: 'Company name (alias)' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.JOB]: [
    { name: 'User Name', variable: 'userName', description: "User's display name" },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Location', variable: 'location', description: 'Job location' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.BILLING]: [
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Service Type', variable: 'serviceType', description: 'Service name (e.g., Screening, Assessment)' },
    { name: 'Remaining Credits', variable: 'remainingCredits', description: 'Credits remaining' },
    { name: 'Total Credits', variable: 'totalCredits', description: 'Total credits allocated' },
    { name: 'Upgrade URL', variable: 'upgradeUrl', description: 'Billing upgrade page link' },
    { name: 'Expiry Date', variable: 'expiryDate', description: 'Subscription expiry date' },
    { name: 'Plan Name', variable: 'planName', description: 'Subscription plan name' },
    { name: 'Next Billing Date', variable: 'nextBillingDate', description: 'Next billing cycle date' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.SCREENING]: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Screening date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Screening time' },
    { name: 'Screening Type', variable: 'screeningType', description: 'Type of screening' },
    { name: 'Organization', variable: 'organization', description: 'Company name' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT]: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Assessment Link', variable: 'assessmentLink', description: 'Link to the assessment' },
    { name: 'Assessment Name', variable: 'assessmentName', description: 'Name of the assessment' },
    { name: 'Deadline', variable: 'deadline', description: 'Assessment completion deadline' },
    { name: 'Organization', variable: 'organization', description: 'Company name' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.APPLICATION]: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Organization', variable: 'organization', description: 'Company name' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.ONBOARDING]: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Start Date', variable: 'startDate', description: 'Employment start date' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Manager Name', variable: 'managerName', description: "Reporting manager's name" }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.NOTIFICATION]: [
    { name: 'Recipient Name', variable: 'recipientName', description: "Recipient's name" },
    { name: 'Message', variable: 'message', description: 'Notification message content' },
    { name: 'Organization', variable: 'organization', description: 'Company name' }
  ]
};

export default EMAIL_TEMPLATE_CATEGORIES;
