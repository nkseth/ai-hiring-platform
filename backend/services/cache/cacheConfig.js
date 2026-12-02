/**
 * Cache Configuration
 * TTL (Time To Live) in seconds for different data types
 */

export const CACHE_TTL = {
  // Long-lived (rarely changes)
  JOB_DEFINITION: 3600,        // 1 hour
  HIRING_FLOW: 3600,           // 1 hour
  ASSESSMENT: 3600,            // 1 hour
  CALL_SCENARIO: 3600,         // 1 hour

  // Medium-lived
  ORG_SETTINGS: 1800,          // 30 minutes
  ORG_CREDITS: 300,            // 5 minutes (frequently updated)
  USER_PERMISSIONS: 900,       // 15 minutes

  // Short-lived (frequently changes)
  JOB_CANDIDATES: 300,         // 5 minutes
  ANALYTICS: 180,              // 3 minutes
  ORG_MEMBERS: 600,            // 10 minutes

  // Very short (highly dynamic)
  SHORT_LIVED: 60,             // 1 minute
  REALTIME: 30,                // 30 seconds
};
