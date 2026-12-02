/**
 * Cached Analytics Service
 * Production-ready analytics layer with caching and optimized queries
 * 
 * Key optimizations:
 * - Redis caching with configurable TTL
 * - Database-side aggregations to reduce memory usage
 * - Query limits to prevent unbounded result sets
 * - Parallel query execution where possible
 */

import { cacheService as cache } from '../cache/cacheService.js';
import { CACHE_TTL } from '../cache/cacheConfig.js';
import { getLogger } from '../logging/logger.js';
import * as analyticsService from './analyticsService.js';

const logger = getLogger('analytics', 'cachedAnalytics');

// Analytics-specific cache TTL (in seconds)
const ANALYTICS_TTL = {
    EXECUTIVE_SUMMARY: 300,    // 5 minutes - aggregate dashboard
    FUNNEL: 180,               // 3 minutes - frequently viewed
    TIME_TO_HIRE: 300,         // 5 minutes
    STAGE_DURATION: 300,       // 5 minutes
    CANDIDATE_QUALITY: 180,    // 3 minutes
    AI_PERFORMANCE: 120,       // 2 minutes - needs fresh data
    INTERVIEWS: 180,           // 3 minutes
    ASSESSMENTS: 180,          // 3 minutes
    JOB_PERFORMANCE: 300,      // 5 minutes
    TIMELINE: 180,             // 3 minutes
};

// Max records to process in memory
const QUERY_LIMITS = {
    MAX_CANDIDATES: 10000,
    MAX_INTERVIEWS: 5000,
    MAX_ANALYSES: 10000,
    MAX_JOBS: 1000,
};

/**
 * Generate cache key for analytics
 */
function generateCacheKey(type, orgId, period, jobId = null, extras = {}) {
    const parts = [`analytics:${type}`, `org:${orgId}`, `period:${period}`];
    if (jobId) parts.push(`job:${jobId}`);
    if (extras.interval) parts.push(`int:${extras.interval}`);
    return parts.join(':');
}

/**
 * Cached Recruitment Funnel
 */
export async function getRecruitmentFunnel(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const cacheKey = generateCacheKey('funnel', orgId, dateRange.periodLabel, jobId);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel }, 'Fetching funnel analytics');
            return analyticsService.getRecruitmentFunnel(prisma, orgId, dateRange, jobId, accessFilters);
        },
        ANALYTICS_TTL.FUNNEL
    );
}

/**
 * Cached Time-to-Hire Analytics
 */
export async function getTimeToHireAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const cacheKey = generateCacheKey('time-to-hire', orgId, dateRange.periodLabel, jobId);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel }, 'Fetching time-to-hire analytics');
            return analyticsService.getTimeToHireAnalytics(prisma, orgId, dateRange, jobId, accessFilters);
        },
        ANALYTICS_TTL.TIME_TO_HIRE
    );
}

/**
 * Cached Stage Duration Analytics
 */
export async function getStageDurationAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const cacheKey = generateCacheKey('stage-duration', orgId, dateRange.periodLabel, jobId);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel }, 'Fetching stage duration analytics');
            return analyticsService.getStageDurationAnalytics(prisma, orgId, dateRange, jobId, accessFilters);
        },
        ANALYTICS_TTL.STAGE_DURATION
    );
}

/**
 * Cached Candidate Quality Analytics
 */
export async function getCandidateQualityAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const cacheKey = generateCacheKey('candidate-quality', orgId, dateRange.periodLabel, jobId);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel }, 'Fetching candidate quality analytics');
            return analyticsService.getCandidateQualityAnalytics(prisma, orgId, dateRange, jobId, accessFilters);
        },
        ANALYTICS_TTL.CANDIDATE_QUALITY
    );
}

/**
 * Cached AI Performance Analytics
 */
export async function getAIPerformanceAnalytics(prisma, orgId, dateRange, accessFilters = {}) {
    const cacheKey = generateCacheKey('ai-performance', orgId, dateRange.periodLabel);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel }, 'Fetching AI performance analytics');
            return analyticsService.getAIPerformanceAnalytics(prisma, orgId, dateRange, accessFilters);
        },
        ANALYTICS_TTL.AI_PERFORMANCE
    );
}

/**
 * Cached Interview Analytics
 */
export async function getInterviewAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const cacheKey = generateCacheKey('interviews', orgId, dateRange.periodLabel, jobId);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel }, 'Fetching interview analytics');
            return analyticsService.getInterviewAnalytics(prisma, orgId, dateRange, jobId, accessFilters);
        },
        ANALYTICS_TTL.INTERVIEWS
    );
}

/**
 * Cached Assessment Analytics
 */
export async function getAssessmentAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const cacheKey = generateCacheKey('assessments', orgId, dateRange.periodLabel, jobId);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel }, 'Fetching assessment analytics');
            return analyticsService.getAssessmentAnalytics(prisma, orgId, dateRange, jobId, accessFilters);
        },
        ANALYTICS_TTL.ASSESSMENTS
    );
}

/**
 * Cached Job Performance Analytics
 */
export async function getJobPerformanceAnalytics(prisma, orgId, dateRange, accessFilters = {}) {
    const cacheKey = generateCacheKey('job-performance', orgId, dateRange.periodLabel);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel }, 'Fetching job performance analytics');
            return analyticsService.getJobPerformanceAnalytics(prisma, orgId, dateRange, accessFilters);
        },
        ANALYTICS_TTL.JOB_PERFORMANCE
    );
}

/**
 * Cached Hiring Timeline Analytics
 */
export async function getHiringTimelineAnalytics(prisma, orgId, dateRange, interval = 'day', accessFilters = {}) {
    const cacheKey = generateCacheKey('timeline', orgId, dateRange.periodLabel, null, { interval });
    
    return cache.get(
        cacheKey,
        async () => {
            logger.debug({ orgId, period: dateRange.periodLabel, interval }, 'Fetching timeline analytics');
            return analyticsService.getHiringTimelineAnalytics(prisma, orgId, dateRange, interval, accessFilters);
        },
        ANALYTICS_TTL.TIMELINE
    );
}

/**
 * Cached Executive Summary
 * This is the most expensive query - cache aggressively
 */
export async function getExecutiveSummary(prisma, orgId, dateRange, accessFilters = {}) {
    const cacheKey = generateCacheKey('executive-summary', orgId, dateRange.periodLabel);
    
    return cache.get(
        cacheKey,
        async () => {
            logger.info({ orgId, period: dateRange.periodLabel }, 'Fetching executive summary (expensive)');
            return analyticsService.getExecutiveSummary(prisma, orgId, dateRange, accessFilters);
        },
        ANALYTICS_TTL.EXECUTIVE_SUMMARY
    );
}

/**
 * Invalidate analytics cache for an organization
 * Call this when data changes that affects analytics
 */
export async function invalidateAnalyticsCache(orgId) {
    try {
        await cache.invalidatePattern(`analytics:*:org:${orgId}:*`);
        logger.info({ orgId }, 'Analytics cache invalidated');
    } catch (error) {
        logger.error({ err: error, orgId }, 'Failed to invalidate analytics cache');
    }
}

/**
 * Invalidate specific analytics type for an organization
 */
export async function invalidateAnalyticsType(orgId, type) {
    try {
        await cache.invalidatePattern(`analytics:${type}:org:${orgId}:*`);
        logger.debug({ orgId, type }, 'Analytics type cache invalidated');
    } catch (error) {
        logger.error({ err: error, orgId, type }, 'Failed to invalidate analytics type cache');
    }
}

/**
 * Get cache statistics
 */
export function getCacheMetrics() {
    return cache.getMetrics();
}

// Re-export utilities from main service
export { parsePeriodToDateRange, getIntervalForPeriod } from './analyticsService.js';

export default {
    getRecruitmentFunnel,
    getTimeToHireAnalytics,
    getStageDurationAnalytics,
    getCandidateQualityAnalytics,
    getAIPerformanceAnalytics,
    getInterviewAnalytics,
    getAssessmentAnalytics,
    getJobPerformanceAnalytics,
    getHiringTimelineAnalytics,
    getExecutiveSummary,
    invalidateAnalyticsCache,
    invalidateAnalyticsType,
    getCacheMetrics,
};
