/**
 * Application Constants
 * 
 * Centralized constants used throughout the application.
 * These are not environment-specific and can be safely committed.
 */

/**
 * Job Processing Types
 */
export const JOB_TYPES = {
  SOURCING: 'SOURCING',
  ASSESSMENT: 'ASSESSMENT',
  SCREENING: 'SCREENING',
  INTERVIEW: 'INTERVIEW',
  JOB_POSTING: 'JOB_POSTING',
  HIRING: 'HIRING',
  OFFER: 'OFFER',
  INTERVIEW_SCHEDULING: 'INTERVIEW_SCHEDULING',
  BACKGROUND_CHECK: 'BACKGROUND_CHECK',
  REFERENCE_CHECK: 'REFERENCE_CHECK',
  DOCUMENT_VERIFICATION: 'DOCUMENT_VERIFICATION',
  OFFER_MANAGEMENT: 'OFFER_MANAGEMENT',
};

/**
 * Pagination Defaults
 */
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
};

/**
 * Cache TTL (in seconds)
 */
export const CACHE_TTL = {
  SHORT: 60,                     // 1 minute
  MEDIUM: 300,                   // 5 minutes
  LONG: 3600,                    // 1 hour
  DAY: 86400,                    // 24 hours
};

/**
 * Supported File Types
 */
export const SUPPORTED_FILE_TYPES = {
  RESUME: ['pdf', 'doc', 'docx'],
  IMAGE: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
  DOCUMENT: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'],
};

/**
 * Email Templates
 */
export const EMAIL_TEMPLATES = {
  WELCOME: 'welcome',
  PASSWORD_RESET: 'password_reset',
  INVITATION: 'invitation',
  CALL_FAILURE: 'call_failure',
  ASSESSMENT_REMINDER: 'assessment_reminder',
};

/**
 * Regex Patterns
 */
export const PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE: /^\+?[1-9]\d{1,14}$/,
  URL: /^https?:\/\/.+/,
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
};

/**
 * Analytics Configuration
 */
export const ANALYTICS = {
  // Time period options
  PERIODS: ['7d', '14d', '30d', '60d', '90d', '6m', '1y', 'ytd', 'all', 'custom'],
  DEFAULT_PERIOD: '30d',
  
  // Earliest date for 'all' period
  EARLIEST_DATE: '2020-01-01',
  
  // Stage order for funnel
  STAGE_ORDER: ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'HIRING', 'REJECTED'],
  
  // Stage display labels
  STAGE_LABELS: {
    SOURCING: 'Applied',
    SCREENING: 'Screening',
    ASSESSMENT: 'Assessment',
    INTERVIEW: 'Interview',
    OFFER: 'Offer Extended',
    HIRING: 'Hired',
    REJECTED: 'Rejected',
  },
  
  // Score ranges for quality distribution
  SCORE_RANGES: {
    EXCELLENT: { min: 80, max: 100, label: 'Excellent (80-100)' },
    GOOD: { min: 60, max: 79, label: 'Good (60-79)' },
    AVERAGE: { min: 40, max: 59, label: 'Average (40-59)' },
    BELOW_AVERAGE: { min: 20, max: 39, label: 'Below Average (20-39)' },
    POOR: { min: 0, max: 19, label: 'Poor (0-19)' },
  },
  
  // Experience ranges (in years)
  EXPERIENCE_RANGES: {
    ENTRY: { min: 0, max: 2, label: 'Entry (0-2 years)' },
    JUNIOR: { min: 3, max: 5, label: 'Junior (3-5 years)' },
    MID: { min: 6, max: 10, label: 'Mid (6-10 years)' },
    SENIOR: { min: 10, max: Infinity, label: 'Senior (10+ years)' },
  },
  
  // Time-to-hire distribution buckets (in days)
  TIME_TO_HIRE_BUCKETS: [
    { min: 0, max: 7, label: '0-7 days' },
    { min: 8, max: 14, label: '8-14 days' },
    { min: 15, max: 30, label: '15-30 days' },
    { min: 31, max: 60, label: '31-60 days' },
    { min: 61, max: Infinity, label: '60+ days' },
  ],
  
  // Assessment score distribution buckets
  ASSESSMENT_SCORE_BUCKETS: [
    { min: 90, max: 100, label: '90-100%' },
    { min: 80, max: 89, label: '80-89%' },
    { min: 70, max: 79, label: '70-79%' },
    { min: 60, max: 69, label: '60-69%' },
    { min: 0, max: 59, label: 'Below 60%' },
  ],
  
  // Thresholds for recommendations
  THRESHOLDS: {
    DROP_OFF_RATE_WARNING: 50,       // % drop-off that triggers warning
    TIME_TO_HIRE_WARNING: 30,        // days average that triggers warning
    HIGH_QUALITY_MIN: 70,            // score to be considered high quality
    HIGH_QUALITY_PERCENTAGE_MIN: 30, // % high quality needed
    NO_SHOW_RATE_WARNING: 15,        // % no-show that triggers warning
    OFFER_DECLINE_WARNING: 25,       // % decline that triggers warning
    QUEUE_BACKLOG_HIGH: 100,         // jobs waiting is considered high
    QUEUE_BACKLOG_MEDIUM: 50,        // jobs waiting is considered medium
  },
  
  // Top items limits
  TOP_JOBS_LIMIT: 10,
  TOP_SOURCES_LIMIT: 10,
};

export default {
  JOB_TYPES,
  PAGINATION,
  CACHE_TTL,
  SUPPORTED_FILE_TYPES,
  EMAIL_TEMPLATES,
  PATTERNS,
  ANALYTICS,
};
