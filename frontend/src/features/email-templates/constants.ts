// Email Template Categories, Variables, and Settings — shared constants
// Mirrors backend emailTemplateCategories.js exports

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
} as const;

export type EmailCategory =
  (typeof EMAIL_TEMPLATE_CATEGORIES)[keyof typeof EMAIL_TEMPLATE_CATEGORIES];

export const EMAIL_TEMPLATE_CATEGORY_LABELS: Record<EmailCategory, string> = {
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

export const EMAIL_CATEGORY_DESCRIPTIONS: Record<EmailCategory, string> = {
  [EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION]:
    'Password resets, OTPs, account creation, and login-related emails',
  [EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION]:
    'Organization invitations, verification, and creation notifications',
  [EMAIL_TEMPLATE_CATEGORIES.INTERVIEW]:
    'Interview scheduling, rescheduling, reminders, and cancellation emails',
  [EMAIL_TEMPLATE_CATEGORIES.OFFER]:
    'Job offer letters, acceptance, and decline notifications',
  [EMAIL_TEMPLATE_CATEGORIES.JOB]:
    'Job posting, closure, and deletion notifications',
  [EMAIL_TEMPLATE_CATEGORIES.BILLING]:
    'Credit alerts, subscription warnings, and payment notifications',
  [EMAIL_TEMPLATE_CATEGORIES.NOTIFICATION]:
    'General system notifications and alerts',
  [EMAIL_TEMPLATE_CATEGORIES.SCREENING]:
    'Screening call scheduling, rescheduling, and status updates',
  [EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT]:
    'Assessment invitations, reminders, and completion notifications',
  [EMAIL_TEMPLATE_CATEGORIES.APPLICATION]:
    'Application received and rejection notifications',
  [EMAIL_TEMPLATE_CATEGORIES.ONBOARDING]:
    'Employee onboarding welcome and setup emails'
};

export const ALWAYS_ENABLED_CATEGORIES: EmailCategory[] = [
  EMAIL_TEMPLATE_CATEGORIES.AUTHENTICATION,
  EMAIL_TEMPLATE_CATEGORIES.BILLING
];

export interface CategoryVariable {
  name: string;
  variable: string;
  description: string;
}

export const CATEGORY_VARIABLES: Record<EmailCategory, CategoryVariable[]> = {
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
    { name: 'Created By Admin', variable: 'createdByAdmin', description: 'Created by admin text' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.ORGANIZATION]: [
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Join Link', variable: 'joinLink', description: 'Organization invitation link' },
    { name: 'Dashboard URL', variable: 'dashboardUrl', description: 'Dashboard link' },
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
    { name: 'Platform', variable: 'platform', description: 'Interview platform' },
    { name: 'Reason', variable: 'reason', description: 'Reason for cancellation' }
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
    { name: 'Location', variable: 'location', description: 'Job location' },
    { name: 'Job ID', variable: 'jobId', description: 'Job ID' },
    { name: 'Actor Name', variable: 'actorName', description: 'Name of the person who acted on the job' },
    { name: 'Action Date', variable: 'actionDate', description: 'Date of job closure or deletion' },
    { name: 'Deletion Reason', variable: 'deletionReason', description: 'Reason for job deletion' },
    { name: 'Total Applications', variable: 'totalApplications', description: 'Total number of applications' },
    { name: 'Interviewed Candidates', variable: 'interviewedCandidates', description: 'Candidates interviewed' },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Dashboard Link', variable: 'dashboardLink', description: 'Link to dashboard' }
  ],
  [EMAIL_TEMPLATE_CATEGORIES.BILLING]: [
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Service Type', variable: 'serviceType', description: 'Service name (e.g., Screening, Assessment)' },
    { name: 'Remaining Credits', variable: 'remainingCredits', description: 'Credits remaining' },
    { name: 'Total Credits', variable: 'totalCredits', description: 'Total credits allocated' },
    { name: 'Credit Threshold', variable: 'threshold', description: 'Low credit threshold' },
    { name: 'Usage Percentage', variable: 'usagePercentage', description: 'Percentage of credits used' },
    { name: 'Days Remaining', variable: 'daysRemaining', description: 'Days remaining in subscription' },
    { name: 'Days Label', variable: 'daysLabel', description: 'Label for days remaining (e.g. 5 Days)' },
    { name: 'Expiry Date', variable: 'expiryDate', description: 'Subscription expiry date' },
    { name: 'Formatted Expiry Date', variable: 'expiryDateFormatted', description: 'Formatted subscription expiry date' },
    { name: 'Plan Name', variable: 'planName', description: 'Subscription plan name' },
    { name: 'Upgrade URL', variable: 'upgradeUrl', description: 'Billing upgrade page link' }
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

/**
 * Per-email-type variable definitions.
 * Shows only the variables that are actually available for each specific
 * email sub-type, so users see context-appropriate suggestions.
 */
export const EMAIL_TYPE_VARIABLES: Record<string, CategoryVariable[]> = {
  // ── Authentication ──────────────────────────────────────────────────
  RESET_PASSWORD: [
    { name: 'Reset Link', variable: 'resetLink', description: 'Password reset URL' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  EMAIL_OTP: [
    { name: 'OTP', variable: 'otp', description: 'One-time verification code' },
    { name: 'Expiry Minutes', variable: 'expiryMinutes', description: 'OTP expiry duration in minutes' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  USER_CREATED: [
    { name: 'First Name', variable: 'firstName', description: "User's first name" },
    { name: 'Email', variable: 'email', description: "User's email address" },
    { name: 'Password', variable: 'password', description: 'Temporary password' },
    { name: 'Login URL', variable: 'loginUrl', description: 'Application login page URL' },
    { name: 'Created By Admin', variable: 'createdByAdmin', description: 'Created by admin text' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  PASSWORD_GENERATED: [
    { name: 'First Name', variable: 'firstName', description: "User's first name" },
    { name: 'New Password', variable: 'newPassword', description: 'Generated new password' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  WELCOME: [
    { name: 'User Name', variable: 'userName', description: "User's display name" },
    { name: 'Dashboard URL', variable: 'dashboardUrl', description: 'Dashboard link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],

  // ── Organization ────────────────────────────────────────────────────
  ORGANIZATION_JOIN: [
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Join Link', variable: 'joinLink', description: 'Organization invitation link' },
    { name: 'Dashboard URL', variable: 'dashboardUrl', description: 'Dashboard link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  ORGANIZATION_JOINED: [
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Join Link', variable: 'joinLink', description: 'Organization invitation link' },
    { name: 'Dashboard URL', variable: 'dashboardUrl', description: 'Dashboard link' },

  ],
  ORGANIZATION_VERIFIED: [
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Dashboard Link', variable: 'dashboardLink', description: 'Dashboard link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  ORGANIZATION_CREATED: [
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Verification Link', variable: 'verificationLink', description: 'Organization verification link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  ORG_VERIFICATION_SUCCESS: [
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Dashboard Link', variable: 'dashboardLink', description: 'Dashboard link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  ORG_CREATION_VERIFICATION: [
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Verification Link', variable: 'verificationLink', description: 'Organization verification link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],

  // ── Interview ───────────────────────────────────────────────────────
  INTERVIEW_SCHEDULED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Candidate Email', variable: 'candidateEmail', description: "Candidate's email" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Interview date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Interview time' },
    { name: 'Duration', variable: 'duration', description: 'Interview duration in minutes' },
    { name: 'Meeting Link', variable: 'meetLink', description: 'Video meeting link' },
    { name: 'Description', variable: 'description', description: 'Interview description or notes' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Position', variable: 'position', description: 'Job position title' },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job title' },

  ],
  INTERVIEW_CANDIDATE: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Interview date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Interview time' },
    { name: 'Duration', variable: 'duration', description: 'Interview duration in minutes' },
    { name: 'Meeting Link', variable: 'meetLink', description: 'Video meeting link' },
    { name: 'Description', variable: 'description', description: 'Interview description or notes' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  INTERVIEW_PARTICIPANT: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Candidate Email', variable: 'candidateEmail', description: "Candidate's email" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Interview date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Interview time' },
    { name: 'Duration', variable: 'duration', description: 'Interview duration in minutes' },
    { name: 'Meeting Link', variable: 'meetLink', description: 'Video meeting link' },
    { name: 'Description', variable: 'description', description: 'Interview description or notes' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  INTERVIEW_RESCHEDULED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Candidate Email', variable: 'candidateEmail', description: "Candidate's email" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'New Date', variable: 'newDate', description: 'Rescheduled date' },
    { name: 'New Time', variable: 'newTime', description: 'Rescheduled time' },
    { name: 'Duration', variable: 'duration', description: 'Interview duration in minutes' },
    { name: 'Meeting Link', variable: 'meetLink', description: 'Video meeting link' },
    { name: 'Description', variable: 'description', description: 'Interview description or notes' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },

  ],
  INTERVIEW_RESCHEDULE_CANDIDATE: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'New Date', variable: 'newDate', description: 'Rescheduled date' },
    { name: 'New Time', variable: 'newTime', description: 'Rescheduled time' },
    { name: 'Duration', variable: 'duration', description: 'Interview duration in minutes' },
    { name: 'Meeting Link', variable: 'meetLink', description: 'Video meeting link' },
    { name: 'Description', variable: 'description', description: 'Interview description or notes' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  INTERVIEW_RESCHEDULE_PARTICIPANT: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Candidate Email', variable: 'candidateEmail', description: "Candidate's email" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'New Date', variable: 'newDate', description: 'Rescheduled date' },
    { name: 'New Time', variable: 'newTime', description: 'Rescheduled time' },
    { name: 'Duration', variable: 'duration', description: 'Interview duration in minutes' },
    { name: 'Meeting Link', variable: 'meetLink', description: 'Video meeting link' },
    { name: 'Description', variable: 'description', description: 'Interview description or notes' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  INTERVIEW_CANCELLED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Original interview date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Original interview time' },
    { name: 'Platform', variable: 'platform', description: 'Interview platform' },
    { name: 'Reason', variable: 'reason', description: 'Reason for cancellation' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  INTERVIEW_REMINDER: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Title', variable: 'title', description: 'Interview title' },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Interview date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Interview time' },
    { name: 'Duration', variable: 'duration', description: 'Interview duration in minutes' },
    { name: 'Meeting Link', variable: 'meetLink', description: 'Video meeting link' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],

  // ── Offer ───────────────────────────────────────────────────────────
  OFFER_SENT: [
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
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  OFFER_LETTER: [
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
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  OFFER_ACCEPTED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Joining Date', variable: 'joiningDate', description: 'Expected start date' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  OFFER_DECLINED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],

  // ── Job ─────────────────────────────────────────────────────────────
  JOB_POSTED: [
    { name: 'User Name', variable: 'userName', description: "User's display name" },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Location', variable: 'location', description: 'Job location' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  JOB_CLOSED: [
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Job ID', variable: 'jobId', description: 'Job ID' },
    { name: 'Closed By', variable: 'closedBy', description: 'Name of the person who closed the job' },
    { name: 'Closure Date', variable: 'closureDate', description: 'Date of job closure' },
    { name: 'Total Applications', variable: 'totalApplications', description: 'Total number of applications' },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Dashboard Link', variable: 'dashboardLink', description: 'Link to dashboard' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  JOB_CLOSURE: [
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Job ID', variable: 'jobId', description: 'Job ID' },
    { name: 'Closed By', variable: 'closedBy', description: 'Name of the person who closed the job' },
    { name: 'Closure Date', variable: 'closureDate', description: 'Date of job closure' },
    { name: 'Total Applications', variable: 'totalApplications', description: 'Total number of applications' },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Dashboard Link', variable: 'dashboardLink', description: 'Link to dashboard' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  JOB_DELETED: [
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Job ID', variable: 'jobId', description: 'Job ID' },
    { name: 'Deleted By', variable: 'deletedBy', description: 'Name of the person who deleted the job' },
    { name: 'Deletion Date', variable: 'deletionDate', description: 'Date of job deletion' },
    { name: 'Deletion Reason', variable: 'deletionReason', description: 'Reason for job deletion' },
    { name: 'Total Applications', variable: 'totalApplications', description: 'Total number of applications' },
    { name: 'Interviewed Candidates', variable: 'interviewedCandidates', description: 'Candidates interviewed' },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  JOB_DELETION: [
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Job ID', variable: 'jobId', description: 'Job ID' },
    { name: 'Deleted By', variable: 'deletedBy', description: 'Name of the person who deleted the job' },
    { name: 'Deletion Date', variable: 'deletionDate', description: 'Date of job deletion' },
    { name: 'Deletion Reason', variable: 'deletionReason', description: 'Reason for job deletion' },
    { name: 'Total Applications', variable: 'totalApplications', description: 'Total number of applications' },
    { name: 'Interviewed Candidates', variable: 'interviewedCandidates', description: 'Candidates interviewed' },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],

  // ── Billing ─────────────────────────────────────────────────────────
  LOW_CREDIT: [
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Service Type', variable: 'serviceType', description: 'Service name' },
    { name: 'Remaining Credits', variable: 'remainingCredits', description: 'Credits remaining' },
    { name: 'Total Credits', variable: 'totalCredits', description: 'Total credits allocated' },
    { name: 'Credit Threshold', variable: 'threshold', description: 'Low credit threshold' },
    { name: 'Usage Percentage', variable: 'usagePercentage', description: 'Percentage of credits used' },
    { name: 'Upgrade URL', variable: 'upgradeUrl', description: 'Billing upgrade page link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  LOW_CREDIT_WARNING: [
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Service Type', variable: 'serviceType', description: 'Service name' },
    { name: 'Remaining Credits', variable: 'remainingCredits', description: 'Credits remaining' },
    { name: 'Total Credits', variable: 'totalCredits', description: 'Total credits allocated' },
    { name: 'Credit Threshold', variable: 'threshold', description: 'Low credit threshold' },
    { name: 'Usage Percentage', variable: 'usagePercentage', description: 'Percentage of credits used' },
    { name: 'Upgrade URL', variable: 'upgradeUrl', description: 'Billing upgrade page link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  CREDIT_EXHAUSTED: [
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Service Type', variable: 'serviceType', description: 'Service name' },
    { name: 'Upgrade URL', variable: 'upgradeUrl', description: 'Billing upgrade page link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  SUBSCRIPTION_EXPIRY_WARNING: [
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Days Remaining', variable: 'daysRemaining', description: 'Days remaining in subscription' },
    { name: 'Days Label', variable: 'daysLabel', description: 'Label for days remaining' },
    { name: 'Expiry Date', variable: 'expiryDate', description: 'Subscription expiry date' },
    { name: 'Formatted Expiry Date', variable: 'expiryDateFormatted', description: 'Formatted subscription expiry date' },
    { name: 'Current Plan', variable: 'currentPlan', description: 'Current subscription plan' },
    { name: 'Renewal URL', variable: 'renewalUrl', description: 'Subscription renewal link' },
    { name: 'Urgency Info', variable: 'urgency', description: 'Urgency level info' },
    { name: 'Urgency Background', variable: 'urgencyBg', description: 'Urgency banner background color' },
    { name: 'Urgency Color', variable: 'urgencyColor', description: 'Urgency accent color' },
    { name: 'Urgency Text Color', variable: 'urgencyTextColor', description: 'Urgency text color' },
    { name: 'Urgency Title', variable: 'urgencyTitle', description: 'Urgency section title' },
    { name: 'Urgency Icon', variable: 'urgencyIcon', description: 'Urgency icon emoji/symbol' },
    { name: 'Urgency Message', variable: 'urgencyMessage', description: 'Urgency call-to-action message' },
    { name: 'Renewal Button Text', variable: 'renewalButtonText', description: 'Text displayed on the renewal button' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  SUBSCRIPTION_EXPIRED: [
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Expiry Date', variable: 'expiryDate', description: 'Subscription expiry date' },
    { name: 'Formatted Expiry Date', variable: 'expiryDateFormatted', description: 'Formatted subscription expiry date' },
    { name: 'Current Plan', variable: 'currentPlan', description: 'Current subscription plan' },
    { name: 'Renewal URL', variable: 'renewalUrl', description: 'Subscription renewal link' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  SUBSCRIPTION_RENEWED: [
    { name: 'Admin Name', variable: 'adminName', description: "Organization admin's name" },
    { name: 'Organization Name', variable: 'organizationName', description: 'Name of the organization' },
    { name: 'Plan Name', variable: 'planName', description: 'Subscription plan name' },
    { name: 'Next Billing Date', variable: 'nextBillingDate', description: 'Next billing cycle date' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],

  // ── Screening ───────────────────────────────────────────────────────
  SCREENING_SCHEDULED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Screening date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Screening time' },
    { name: 'Screening Type', variable: 'screeningType', description: 'Type of screening' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  SCREENING_RESCHEDULED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Screening date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Screening time' },
    { name: 'Screening Type', variable: 'screeningType', description: 'Type of screening' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  SCREENING_CANCELLED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Scheduled Date', variable: 'scheduledDate', description: 'Screening date' },
    { name: 'Scheduled Time', variable: 'scheduledTime', description: 'Screening time' },
    { name: 'Screening Type', variable: 'screeningType', description: 'Type of screening' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  SCREENING_COMPLETED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],

  // ── Assessment ──────────────────────────────────────────────────────
  ASSESSMENT_INVITATION: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Assessment Link', variable: 'assessmentLink', description: 'Link to the assessment' },
    { name: 'Assessment Name', variable: 'assessmentName', description: 'Name of the assessment' },
    { name: 'Deadline', variable: 'deadline', description: 'Assessment completion deadline' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  ASSESSMENT_REMINDER: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Assessment Link', variable: 'assessmentLink', description: 'Link to the assessment' },
    { name: 'Assessment Name', variable: 'assessmentName', description: 'Name of the assessment' },
    { name: 'Deadline', variable: 'deadline', description: 'Assessment completion deadline' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  ASSESSMENT_COMPLETED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Assessment Name', variable: 'assessmentName', description: 'Name of the assessment' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],

  // ── Application ─────────────────────────────────────────────────────
  APPLICATION_RECEIVED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ],
  APPLICATION_REJECTED: [
    { name: 'Candidate Name', variable: 'candidateName', description: "Candidate's full name" },
    { name: 'Job Title', variable: 'jobTitle', description: 'Job position title' },
    { name: 'Organization', variable: 'organization', description: 'Company name' },
    { name: 'Year', variable: 'year', description: 'Current year' }
  ]
};

/**
 * Get variables for a specific email type, falling back to category variables
 * if no per-type mapping exists.
 */
export function getVariablesForEmailType(
  emailType: string | null | undefined,
  category: EmailCategory | null | undefined
): CategoryVariable[] {
  if (emailType && EMAIL_TYPE_VARIABLES[emailType]) {
    return EMAIL_TYPE_VARIABLES[emailType];
  }
  if (category && CATEGORY_VARIABLES[category]) {
    return CATEGORY_VARIABLES[category];
  }
  return [];
}

// Flat list of all unique variables across all categories (for backward compat / edit dialog)
const seen = new Set<string>();
export const ALL_EMAIL_TEMPLATE_VARIABLES: {
  name: string;
  value: string;
  description: string;
}[] = [];

for (const vars of Object.values(CATEGORY_VARIABLES)) {
  for (const v of vars) {
    if (!seen.has(v.variable)) {
      seen.add(v.variable);
      ALL_EMAIL_TEMPLATE_VARIABLES.push({
        name: v.name,
        value: `{{${v.variable}}}`,
        description: v.description
      });
    }
  }
}

// All category keys as an array (for selects / iteration)
export const ALL_CATEGORIES = Object.values(
  EMAIL_TEMPLATE_CATEGORIES
) as EmailCategory[];

// Categories that orgs can manage
// Excludes: authentication, billing (system-only), onboarding, notification, assessment (not exposed in org UI)
const HIDDEN_FROM_ORG = [
  ...ALWAYS_ENABLED_CATEGORIES,
  EMAIL_TEMPLATE_CATEGORIES.ONBOARDING,
  EMAIL_TEMPLATE_CATEGORIES.NOTIFICATION,
  EMAIL_TEMPLATE_CATEGORIES.ASSESSMENT
] as EmailCategory[];

export const ORG_MANAGEABLE_CATEGORIES = ALL_CATEGORIES.filter(
  (c) => !HIDDEN_FROM_ORG.includes(c)
);

// Email type labels — human-readable names for each email type
export const EMAIL_TYPE_LABELS: Record<string, string> = {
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

// Email types grouped by category
export const EMAIL_CATEGORY_EMAIL_TYPES: Record<EmailCategory, string[]> = {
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

export interface EmailSettings {
  enabledCategories: EmailCategory[];
  alwaysEnabledCategories: EmailCategory[];
  disabledEmailTypes: string[];
}

export interface EmailCategoryMeta {
  key: string;
  label: string;
  description: string;
  emailTypes: { key: string; label: string }[];
  variables: CategoryVariable[];
  alwaysEnabled: boolean;
}
