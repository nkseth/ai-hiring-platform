/**
 * Advanced Time-Dependent Analytics Handlers
 * 
 * All endpoints support:
 * - period: 7d, 14d, 30d, 60d, 90d, 6m, 1y, ytd, all, custom
 * - from/to: Custom date range (YYYY-MM-DD format)
 * - jobId: Optional filter by specific job
 * 
 * Uses cached analytics for production scalability
 */

// Import from cached service for production scalability
import {
    parsePeriodToDateRange,
    getIntervalForPeriod,
    getRecruitmentFunnel,
    getTimeToHireAnalytics,
    getStageDurationAnalytics,
    getCandidateQualityAnalytics,
    getAIPerformanceAnalytics,
    getInterviewAnalytics,
    getAssessmentAnalytics,
    getJobPerformanceAnalytics,
    getHiringTimelineAnalytics,
    getExecutiveSummary
} from '../../../services/analytics/cachedAnalyticsService.js';

import {
    buildJobFilter,
    buildCandidateFilter
} from '../helpers.js';

/**
 * Get organization timezone
 * @param {Object} prisma - Prisma client
 * @param {number} orgId - Organization ID
 * @returns {Promise<string>} - Timezone string (defaults to 'UTC')
 */
async function getOrgTimezone(prisma, orgId) {
    try {
        const org = await prisma.organizations.findUnique({
            where: { id: orgId },
            select: { timezone: true }
        });
        return org?.timezone || 'UTC';
    } catch (error) {
        return 'UTC';
    }
}

/**
 * Common query params schema for time-dependent endpoints
 */
export const timeQuerySchema = {
    type: 'object',
    properties: {
        period: {
            type: 'string',
            enum: ['7d', '14d', '30d', '60d', '90d', '6m', '1y', 'ytd', 'all', 'custom'],
            default: '30d',
            description: 'Time period for analytics'
        },
        from: {
            type: 'string',
            pattern: '^\\d{4}-\\d{2}-\\d{2}$',
            description: 'Start date for custom period (YYYY-MM-DD)'
        },
        to: {
            type: 'string',
            pattern: '^\\d{4}-\\d{2}-\\d{2}$',
            description: 'End date for custom period (YYYY-MM-DD)'
        },
        jobId: {
            type: 'integer',
            description: 'Filter by specific job ID'
        }
    }
};

/**
 * Extended query params with interval
 */
export const timelineQuerySchema = {
    ...timeQuerySchema,
    properties: {
        ...timeQuerySchema.properties,
        interval: {
            type: 'string',
            enum: ['day', 'week', 'month'],
            default: 'auto',
            description: 'Data grouping interval (auto selects based on period)'
        }
    }
};

/**
 * Common response wrapper
 */
function wrapResponse(data, orgId, period) {
    return {
        success: true,
        data: data,
        meta: {
            organizationId: orgId,
            generatedAt: new Date().toISOString(),
            requestedPeriod: period || '30d'
        }
    };
}

/**
 * GET /analytics/advanced/funnel
 * Recruitment funnel with stage conversion rates
 */
export async function funnelHandler(request, reply) {
    const { period = '30d', from, to, jobId } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getRecruitmentFunnel(
            request.server.prisma,
            orgId,
            dateRange,
            jobId,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Funnel analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate funnel analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/time-to-hire
 * Time-to-hire metrics with category breakdown
 */
export async function timeToHireHandler(request, reply) {
    const { period = '30d', from, to, jobId } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getTimeToHireAnalytics(
            request.server.prisma,
            orgId,
            dateRange,
            jobId,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Time-to-hire analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate time-to-hire analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/stage-duration
 * Average time spent in each hiring stage
 */
export async function stageDurationHandler(request, reply) {
    const { period = '30d', from, to, jobId } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getStageDurationAnalytics(
            request.server.prisma,
            orgId,
            dateRange,
            jobId,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Stage duration analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate stage duration analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/candidate-quality
 * Candidate quality scores and distributions
 */
export async function candidateQualityHandler(request, reply) {
    const { period = '30d', from, to, jobId } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getCandidateQualityAnalytics(
            request.server.prisma,
            orgId,
            dateRange,
            jobId,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Candidate quality analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate candidate quality analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/ai-performance
 * AI analysis success rates and processing times
 */
export async function aiPerformanceHandler(request, reply) {
    const { period = '30d', from, to } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getAIPerformanceAnalytics(
            request.server.prisma,
            orgId,
            dateRange,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'AI performance analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate AI performance analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/interviews
 * Interview completion rates, no-shows, rescheduling
 */
export async function interviewsHandler(request, reply) {
    const { period = '30d', from, to, jobId } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getInterviewAnalytics(
            request.server.prisma,
            orgId,
            dateRange,
            jobId,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Interview analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate interview analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/assessments
 * Assessment pass rates, score distributions
 */
export async function assessmentsHandler(request, reply) {
    const { period = '30d', from, to, jobId } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getAssessmentAnalytics(
            request.server.prisma,
            orgId,
            dateRange,
            jobId,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Assessment analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate assessment analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/jobs
 * Job performance metrics and comparisons
 */
export async function jobsHandler(request, reply) {
    const { period = '30d', from, to } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getJobPerformanceAnalytics(
            request.server.prisma,
            orgId,
            dateRange,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Job performance analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate job performance analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/timeline
 * Hiring activity over time with configurable intervals
 */
export async function timelineHandler(request, reply) {
    const { period = '30d', from, to, interval } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const actualInterval = interval === 'auto' || !interval 
            ? getIntervalForPeriod(period)
            : interval;
            
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getHiringTimelineAnalytics(
            request.server.prisma,
            orgId,
            dateRange,
            actualInterval,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Timeline analytics error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate timeline analytics',
            message: error.message
        });
    }
}

/**
 * GET /analytics/advanced/executive-summary
 * High-level overview with recommendations
 */
export async function executiveSummaryHandler(request, reply) {
    const { period = '30d', from, to } = request.query;
    const orgId = request.user.currentOrganizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles;
    
    try {
        const timezone = await getOrgTimezone(request.server.prisma, orgId);
        const dateRange = parsePeriodToDateRange(period, from, to, timezone);
        const accessFilters = {
            jobFilter: buildJobFilter(orgId, userId, userRoles),
            candidateFilter: buildCandidateFilter(orgId, userId, userRoles),
            userRoles,
            userId
        };

        const data = await getExecutiveSummary(
            request.server.prisma,
            orgId,
            dateRange,
            accessFilters
        );
        
        return wrapResponse(data, orgId, period);
    } catch (error) {
        request.log.error(error, 'Executive summary error');
        return reply.status(500).send({
            success: false,
            error: 'Failed to generate executive summary',
            message: error.message
        });
    }
}

export default {
    funnelHandler,
    timeToHireHandler,
    stageDurationHandler,
    candidateQualityHandler,
    aiPerformanceHandler,
    interviewsHandler,
    assessmentsHandler,
    jobsHandler,
    timelineHandler,
    executiveSummaryHandler,
    timeQuerySchema,
    timelineQuerySchema
};
