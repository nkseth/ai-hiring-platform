/**
 * Cached Overview Service
 * Same cache-wrapper pattern as cachedAnalyticsService.js, applied to the
 * /dashboard/overview/* routes (statistics, recent-activity).
 */

import { cacheService as cache } from '../cache/cacheService.js';

const OVERVIEW_TTL = {
  STATISTICS: 90,       // 1.5 minutes
  RECENT_ACTIVITY: 30,  // 30 seconds - keep this one fresh, it's a feed
};

// userId is part of the key (not just orgId) because RBAC data scope for
// legacy "member" roles is per-user ("own" jobs only) — keying on orgId alone
// would leak one member's cached results to another member in the same org.
function buildCacheKey(type, orgId, userId, params = {}) {
  const parts = [`overview:${type}`, `org:${orgId}`, `user:${userId}`];
  Object.keys(params).sort().forEach((key) => {
    const value = params[key];
    if (value !== undefined && value !== null && value !== '') {
      parts.push(`${key}:${value}`);
    }
  });
  return parts.join(':');
}

export async function withStatisticsCache(orgId, userId, params, fetchFn) {
  return cache.get(buildCacheKey('statistics', orgId, userId, params), fetchFn, OVERVIEW_TTL.STATISTICS);
}

export async function withRecentActivityCache(orgId, userId, params, fetchFn) {
  return cache.get(buildCacheKey('recent-activity', orgId, userId, params), fetchFn, OVERVIEW_TTL.RECENT_ACTIVITY);
}
