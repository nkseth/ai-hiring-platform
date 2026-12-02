import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Prisma } = require('../../generated/prisma/index.js');
import { ANALYTICS } from '../../config/constants.js';

/**
 * Analytics Service - Time-Dependent HR Analytics
 * 
 * Provides comprehensive analytics for:
 * - Recruitment Funnel
 * - Time-to-Hire
 * - Source Effectiveness
 * - Job Performance
 * - Candidate Quality
 * - AI Performance
 * - Interview Analytics
 * - Offer Analytics
 * - Assessment Analytics
 */

// ============================================
// DATE RANGE UTILITIES
// ============================================

/**
 * Get current date in organization's timezone
 * @param {string} timezone - IANA timezone string (e.g., 'America/New_York')
 * @returns {Object} - Date info in org timezone
 */
function getDateInTimezone(timezone = 'UTC') {
    const now = new Date();
    
    // Get the date string in the target timezone
    const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
    
    const dateStr = formatter.format(now); // Returns YYYY-MM-DD format
    return dateStr;
}

/**
 * Parse period string to date range
 * Supports: 7d, 14d, 30d, 60d, 90d, 6m, 1y, ytd, all, custom
 * @param {string} period - Period string
 * @param {string} customFrom - Custom start date (YYYY-MM-DD)
 * @param {string} customTo - Custom end date (YYYY-MM-DD)
 * @param {string} timezone - Organization timezone (IANA format)
 */
export function parsePeriodToDateRange(period, customFrom = null, customTo = null, timezone = 'UTC') {
    // Get today's date in organization's timezone
    const todayStr = getDateInTimezone(timezone);
    const [year, month, day] = todayStr.split('-').map(Number);
    
    // Create dates at midnight UTC for the timezone-adjusted dates
    const endDate = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
    let startDate;
    
    switch (period) {
        case '7d':
            startDate = new Date(Date.UTC(year, month - 1, day - 6, 0, 0, 0, 0));
            break;
        case '14d':
            startDate = new Date(Date.UTC(year, month - 1, day - 13, 0, 0, 0, 0));
            break;
        case '30d':
            startDate = new Date(Date.UTC(year, month - 1, day - 29, 0, 0, 0, 0));
            break;
        case '60d':
            startDate = new Date(Date.UTC(year, month - 1, day - 59, 0, 0, 0, 0));
            break;
        case '90d':
            startDate = new Date(Date.UTC(year, month - 1, day - 89, 0, 0, 0, 0));
            break;
        case '6m':
            startDate = new Date(Date.UTC(year, month - 7, day, 0, 0, 0, 0));
            break;
        case '1y':
            startDate = new Date(Date.UTC(year - 1, month - 1, day, 0, 0, 0, 0));
            break;
        case 'ytd':
            startDate = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
            break;
        case 'custom':
            if (!customFrom || !customTo) {
                throw new Error('Custom period requires from and to dates');
            }
            const [fromY, fromM, fromD] = customFrom.split('-').map(Number);
            const [toY, toM, toD] = customTo.split('-').map(Number);
            startDate = new Date(Date.UTC(fromY, fromM - 1, fromD, 0, 0, 0, 0));
            endDate.setTime(Date.UTC(toY, toM - 1, toD, 23, 59, 59, 999));
            break;
        case 'all':
            startDate = new Date(ANALYTICS.EARLIEST_DATE);
            break;
        default:
            startDate = new Date(Date.UTC(year, month - 1, day - 29, 0, 0, 0, 0));
    }
    
    // Calculate previous period for comparison
    const periodLength = endDate.getTime() - startDate.getTime();
    const previousStartDate = new Date(startDate.getTime() - periodLength);
    const previousEndDate = new Date(startDate.getTime() - 1);
    
    return {
        current: { startDate, endDate },
        previous: { startDate: previousStartDate, endDate: previousEndDate },
        periodLabel: period,
        periodDays: Math.ceil(periodLength / (1000 * 60 * 60 * 24)),
        timezone
    };
}

/**
 * Get interval grouping based on period
 */
export function getIntervalForPeriod(period) {
    switch (period) {
        case '7d':
        case '14d':
            return 'day';
        case '30d':
        case '60d':
            return 'week';
        case '90d':
        case '6m':
            return 'month';
        case '1y':
        case 'ytd':
        case 'all':
            return 'month';
        default:
            return 'day';
    }
}

/**
 * Calculate percentage change with proper handling
 */
export function calculateChange(current, previous) {
    if (previous === 0) {
        return current > 0 ? 100 : 0;
    }
    return Math.round(((current - previous) / previous) * 100 * 10) / 10;
}

/**
 * Get trend direction
 */
export function getTrend(change) {
    if (change > 0) return 'up';
    if (change < 0) return 'down';
    return 'neutral';
}

// ============================================
// RECRUITMENT FUNNEL ANALYTICS
// ============================================

export async function getRecruitmentFunnel(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const { candidateFilter = {} } = accessFilters;

    const baseWhere = {
        organizationId: orgId,
        ...candidateFilter,
        deletedAt: null,
        riskStatus: { not: "UNKNOWN" },
        // Exclude candidates from deleted jobs
        job: { 
            deletedAt: null,
            ...(candidateFilter.job || {})
        },
        createdAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate },
        ...(jobId && { jobId: parseInt(jobId) })
    };
    
    const previousWhere = {
        ...baseWhere,
        createdAt: { gte: dateRange.previous.startDate, lte: dateRange.previous.endDate }
    };

    // Get cumulative counts from stageProgress (who reached/started each stage)
    const stageProgressWhere = {
        candidateProgress: {
            jobUser: {
                organizationId: orgId,
                ...candidateFilter,
                deletedAt: null,
                riskStatus: { not: "UNKNOWN" },
                // Also exclude candidates from deleted jobs
                job: { 
                    deletedAt: null,
                    ...(candidateFilter.job || {})
                },
                ...(jobId && { jobId: parseInt(jobId) })
            }
        },
        startedAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate }
    };

    const previousStageProgressWhere = {
        candidateProgress: {
            jobUser: {
                organizationId: orgId,
                ...candidateFilter,
                deletedAt: null,
                riskStatus: { not: "UNKNOWN" },
                // Also exclude candidates from deleted jobs
                job: { 
                    deletedAt: null,
                    ...(candidateFilter.job || {})
                },
                ...(jobId && { jobId: parseInt(jobId) })
            }
        },
        startedAt: { gte: dateRange.previous.startDate, lte: dateRange.previous.endDate }
    };

    // Get cumulative counts from stage progress (who reached each stage)
    const [currentProgress, previousProgress, currentStageCounts, previousStageCounts] = await Promise.all([
        prisma.stageProgress.groupBy({
            by: ['stageType'],
            where: stageProgressWhere,
            _count: { stageType: true }
        }),
        prisma.stageProgress.groupBy({
            by: ['stageType'],
            where: previousStageProgressWhere,
            _count: { stageType: true }
        }),
        // Also get current stage snapshot for reference
        prisma.jobUser.groupBy({
            by: ['currentStage'],
            where: baseWhere,
            _count: { currentStage: true }
        }),
        prisma.jobUser.groupBy({
            by: ['currentStage'],
            where: previousWhere,
            _count: { currentStage: true }
        })
    ]);

    // Get total candidates (those who entered the funnel)
    const [totalCurrent, totalPrevious] = await Promise.all([
        prisma.jobUser.count({ where: baseWhere }),
        prisma.jobUser.count({ where: previousWhere })
    ]);

    const stageOrder = ANALYTICS.STAGE_ORDER;
    const stageLabels = ANALYTICS.STAGE_LABELS;

    // Cumulative counts from stage progress (who reached each stage)
    const currentReached = {};
    const previousReached = {};
    
    currentProgress.forEach(p => {
        currentReached[p.stageType] = p._count.stageType;
    });
    previousProgress.forEach(p => {
        previousReached[p.stageType] = p._count.stageType;
    });

    // Current stage snapshot counts
    const currentInStage = {};
    currentStageCounts.forEach(s => {
        currentInStage[s.currentStage] = s._count.currentStage;
    });

    // For SOURCING, use total candidates as "reached" since everyone starts there
    currentReached['SOURCING'] = totalCurrent;
    previousReached['SOURCING'] = totalPrevious;

    const funnel = stageOrder.map((stage, index) => {
        const reached = currentReached[stage] || 0;
        const previousReachedCount = previousReached[stage] || 0;
        const currentlyIn = currentInStage[stage] || 0;
        
        // Percentage of total candidates who reached this stage
        const percentage = totalCurrent > 0 ? (reached / totalCurrent) * 100 : 0;
        
        // Conversion rate from previous stage (how many who reached prev stage also reached this)
        let conversionRate = 0;
        if (index > 0 && stage !== 'REJECTED') {
            const prevStage = stageOrder[index - 1];
            const prevReached = currentReached[prevStage] || 0;
            conversionRate = prevReached > 0 ? (reached / prevReached) * 100 : 0;
        }

        return {
            stage: stageLabels[stage],
            stageKey: stage,
            count: reached,                    // How many reached this stage
            currentlyInStage: currentlyIn,     // How many are currently in this stage
            previousCount: previousReachedCount,
            change: calculateChange(reached, previousReachedCount),
            trend: getTrend(calculateChange(reached, previousReachedCount)),
            percentage: Math.round(percentage * 10) / 10,
            conversionRate: Math.round(conversionRate * 10) / 10
        };
    });

    // Calculate drop-off analysis (based on cumulative reached counts)
    // Analyze transitions between sequential stages in the funnel
    // REJECTED is excluded as it's a terminal state, not a funnel progression
    const funnelStages = stageOrder.filter(s => s !== 'REJECTED');
    const dropOffAnalysis = [];
    
    for (let i = 0; i < funnelStages.length - 1; i++) {
        const currentStage = funnelStages[i];
        const nextStage = funnelStages[i + 1];
        
        const currentReachedCount = currentReached[currentStage] || 0;
        const nextReachedCount = currentReached[nextStage] || 0;
        
        // Drop-off = candidates who reached current stage but didn't reach next stage
        const dropOff = Math.max(0, currentReachedCount - nextReachedCount);
        const dropOffRate = currentReachedCount > 0 ? (dropOff / currentReachedCount) * 100 : 0;
        
        // Conversion rate = candidates who moved from current to next stage
        const conversionRate = currentReachedCount > 0 ? (nextReachedCount / currentReachedCount) * 100 : 0;
        
        dropOffAnalysis.push({
            from: stageLabels[currentStage],
            fromKey: currentStage,
            to: stageLabels[nextStage],
            toKey: nextStage,
            fromCount: currentReachedCount,
            toCount: nextReachedCount,
            dropOffCount: dropOff,
            dropOffRate: Math.round(dropOffRate * 10) / 10,
            conversionRate: Math.round(conversionRate * 10) / 10
        });
    }

    return {
        funnel,
        totalCandidates: totalCurrent,
        previousTotalCandidates: totalPrevious,
        totalChange: calculateChange(totalCurrent, totalPrevious),
        dropOffAnalysis,
        period: dateRange.periodLabel
    };
}

// ============================================
// TIME-TO-HIRE ANALYTICS
// ============================================

export async function getTimeToHireAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const { candidateFilter = {} } = accessFilters;

    const baseWhere = {
        organizationId: orgId,
        ...candidateFilter,
        deletedAt: null,
        riskStatus: { not: "UNKNOWN" },
        // Exclude candidates from deleted jobs
        job: { 
            deletedAt: null,
            ...(candidateFilter.job || {})
        },
        currentStage: 'HIRING',
        updatedAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate },
        ...(jobId && { jobId: parseInt(jobId) })
    };

    const previousWhere = {
        ...baseWhere,
        updatedAt: { gte: dateRange.previous.startDate, lte: dateRange.previous.endDate }
    };

    const [currentHires, previousHires] = await Promise.all([
        prisma.jobUser.findMany({
            where: baseWhere,
            select: {
                id: true,
                createdAt: true,
                updatedAt: true,
                job: { select: { id: true, title: true, jobCategory: true } }
            }
        }),
        prisma.jobUser.findMany({
            where: previousWhere,
            select: {
                id: true,
                createdAt: true,
                updatedAt: true
            }
        })
    ]);

    // Calculate time-to-hire for each candidate
    const calculateDays = (createdAt, updatedAt) => {
        return Math.ceil((new Date(updatedAt) - new Date(createdAt)) / (1000 * 60 * 60 * 24));
    };

    const currentTimeToHires = currentHires.map(h => calculateDays(h.createdAt, h.updatedAt));
    const previousTimeToHires = previousHires.map(h => calculateDays(h.createdAt, h.updatedAt));

    const avg = arr => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const median = arr => {
        if (arr.length === 0) return 0;
        const sorted = [...arr].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    };

    const currentAvg = Math.round(avg(currentTimeToHires));
    const previousAvg = Math.round(avg(previousTimeToHires));
    const currentMedian = Math.round(median(currentTimeToHires));

    // Time-to-hire by job category
    const byCategory = {};
    currentHires.forEach(hire => {
        const category = hire.job?.jobCategory || 'Uncategorized';
        if (!byCategory[category]) {
            byCategory[category] = [];
        }
        byCategory[category].push(calculateDays(hire.createdAt, hire.updatedAt));
    });

    const timeByCategory = Object.entries(byCategory).map(([category, times]) => ({
        category,
        avgDays: Math.round(avg(times)),
        medianDays: Math.round(median(times)),
        hireCount: times.length
    })).sort((a, b) => a.avgDays - b.avgDays);

    // Distribution buckets from config
    const distribution = {};
    ANALYTICS.TIME_TO_HIRE_BUCKETS.forEach(bucket => {
        distribution[bucket.label] = currentTimeToHires.filter(d => d >= bucket.min && d <= bucket.max).length;
    });

    return {
        averageTimeToHire: {
            current: currentAvg,
            previous: previousAvg,
            change: calculateChange(previousAvg, currentAvg), // Inverse - lower is better
            trend: currentAvg < previousAvg ? 'up' : currentAvg > previousAvg ? 'down' : 'neutral',
            unit: 'days'
        },
        medianTimeToHire: currentMedian,
        totalHires: {
            current: currentHires.length,
            previous: previousHires.length,
            change: calculateChange(currentHires.length, previousHires.length)
        },
        timeByCategory,
        distribution,
        period: dateRange.periodLabel
    };
}

// ============================================
// STAGE DURATION ANALYTICS
// ============================================

export async function getStageDurationAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const { candidateFilter = {} } = accessFilters;

    const stageProgress = await prisma.stageProgress.findMany({
        where: {
            candidateProgress: {
                jobUser: {
                    organizationId: orgId,
                    ...candidateFilter,
                    deletedAt: null,
                    riskStatus: { not: "UNKNOWN" },
                    // Also exclude candidates from deleted jobs
                    job: { 
                        deletedAt: null,
                        ...(candidateFilter.job || {})
                    },
                    ...(jobId && { jobId: parseInt(jobId) })
                }
            },
            status: 'COMPLETED',
            completedAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate }
        },
        select: {
            stageType: true,
            startedAt: true,
            completedAt: true
        }
    });

    const stageData = {};
    stageProgress.forEach(sp => {
        if (!sp.startedAt || !sp.completedAt) return;
        
        const duration = Math.ceil(
            (new Date(sp.completedAt) - new Date(sp.startedAt)) / (1000 * 60 * 60) // hours
        );
        
        if (!stageData[sp.stageType]) {
            stageData[sp.stageType] = [];
        }
        stageData[sp.stageType].push(duration);
    });

    const avg = arr => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const stageDurations = Object.entries(stageData).map(([stage, durations]) => ({
        stage,
        avgHours: Math.round(avg(durations)),
        avgDays: Math.round(avg(durations) / 24 * 10) / 10,
        minHours: Math.min(...durations),
        maxHours: Math.max(...durations),
        completedCount: durations.length
    })).sort((a, b) => {
        const order = ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'HIRING'];
        return order.indexOf(a.stage) - order.indexOf(b.stage);
    });

    const totalAvgHours = stageDurations.reduce((sum, s) => sum + s.avgHours, 0);

    return {
        stageDurations,
        totalProcessingTime: {
            hours: totalAvgHours,
            days: Math.round(totalAvgHours / 24 * 10) / 10
        },
        bottleneck: stageDurations.reduce((max, s) => s.avgHours > max.avgHours ? s : max, { avgHours: 0 }),
        period: dateRange.periodLabel
    };
}

// ============================================
// CANDIDATE QUALITY ANALYTICS
// ============================================

export async function getCandidateQualityAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const { candidateFilter = {} } = accessFilters;

    const baseWhere = {
        organizationId: orgId,
        ...candidateFilter,
        deletedAt: null,
        riskStatus: { not: "UNKNOWN" },
        // Exclude candidates from deleted jobs
        job: { 
            deletedAt: null,
            ...(candidateFilter.job || {})
        },
        createdAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate },
        ...(jobId && { jobId: parseInt(jobId) })
    };

    // Use database aggregations for scalability instead of loading all records
    const [
        totalCount,
        avgScore,
        riskCounts,
        scoreCounts,
        experienceCounts,
        highQualityCount
    ] = await Promise.all([
        // Total count
        prisma.jobUser.count({ where: baseWhere }),
        
        // Average score using aggregate
        prisma.jobUser.aggregate({
            where: baseWhere,
            _avg: { jobFitScore: true }
        }),
        
        // Risk distribution using groupBy
        prisma.jobUser.groupBy({
            by: ['riskStatus'],
            where: baseWhere,
            _count: { riskStatus: true }
        }),
        
        // Score ranges - use raw query for bucket counting
        prisma.$queryRaw`
            SELECT 
                CASE 
                    WHEN job_fit_score >= 80 THEN 'Excellent (80-100)'
                    WHEN job_fit_score >= 60 THEN 'Good (60-79)'
                    WHEN job_fit_score >= 40 THEN 'Average (40-59)'
                    WHEN job_fit_score >= 20 THEN 'Below Average (20-39)'
                    ELSE 'Poor (0-19)'
                END as score_range,
                COUNT(*) as count
            FROM job_users
            WHERE organization_id = ${orgId}
            AND deleted_at IS NULL
            AND risk_status != 'UNKNOWN'
            AND created_at >= ${dateRange.current.startDate}
            AND created_at <= ${dateRange.current.endDate}
            ${jobId ? Prisma.sql`AND job_id = ${parseInt(jobId)}` : Prisma.empty}
            GROUP BY score_range
        `,
        
        // Experience ranges - use raw query
        prisma.$queryRaw`
            SELECT 
                CASE 
                    WHEN experience IS NULL THEN 'Not Specified'
                    WHEN experience <= 2 THEN 'Entry (0-2 years)'
                    WHEN experience <= 5 THEN 'Junior (3-5 years)'
                    WHEN experience <= 10 THEN 'Mid (6-10 years)'
                    ELSE 'Senior (10+ years)'
                END as experience_range,
                COUNT(*) as count
            FROM job_users
            WHERE organization_id = ${orgId}
            AND deleted_at IS NULL
            AND risk_status != 'UNKNOWN'
            AND created_at >= ${dateRange.current.startDate}
            AND created_at <= ${dateRange.current.endDate}
            ${jobId ? Prisma.sql`AND job_id = ${parseInt(jobId)}` : Prisma.empty}
            GROUP BY experience_range
        `,
        
        // High quality count
        prisma.jobUser.count({
            where: { ...baseWhere, jobFitScore: { gte: 70 } }
        })
    ]);

    // Transform risk counts to object
    const riskDistribution = { LOW: 0, MEDIUM: 0, HIGH: 0 };
    riskCounts.forEach(r => {
        if (r.riskStatus in riskDistribution) {
            riskDistribution[r.riskStatus] = r._count.riskStatus;
        }
    });

    // Transform score distribution
    const scoreDistribution = {};
    ANALYTICS.SCORE_RANGES && Object.values(ANALYTICS.SCORE_RANGES).forEach(range => {
        scoreDistribution[range.label] = 0;
    });
    scoreCounts.forEach(s => {
        scoreDistribution[s.score_range] = Number(s.count);
    });

    // Transform experience distribution
    const experienceDistribution = {};
    experienceCounts.forEach(e => {
        experienceDistribution[e.experience_range] = Number(e.count);
    });

    return {
        totalCandidates: totalCount,
        averageJobFitScore: Math.round(avgScore._avg.jobFitScore || 0),
        scoreDistribution,
        riskDistribution,
        experienceDistribution,
        qualityIndicators: {
            highQualityPercentage: totalCount > 0 
                ? Math.round((highQualityCount / totalCount) * 100)
                : 0,
            lowRiskPercentage: totalCount > 0
                ? Math.round((riskDistribution.LOW / totalCount) * 100)
                : 0
        },
        period: dateRange.periodLabel
    };
}

// ============================================
// AI PERFORMANCE ANALYTICS
// ============================================

export async function getAIPerformanceAnalytics(prisma, orgId, dateRange, accessFilters = {}) {
    // Use database-side aggregations for scalability
    const baseWhere = {
        organizationId: orgId,
        createdAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate }
    };

    // Parallel database aggregations instead of loading all records
    const [statusCounts, typeCounts, avgProcessingTime] = await Promise.all([
        // Status breakdown using groupBy
        prisma.analysisQueue.groupBy({
            by: ['status'],
            where: baseWhere,
            _count: { status: true }
        }),
        
        // Type breakdown with status using groupBy
        prisma.analysisQueue.groupBy({
            by: ['type', 'status'],
            where: baseWhere,
            _count: { _all: true }
        }),
        
        // Average processing time for completed analyses
        // Note: analysis_queue has no @map on fields, so all columns use camelCase with quotes
        prisma.$queryRaw`
            SELECT 
                type,
                AVG(EXTRACT(EPOCH FROM ("completedAt" - "startedAt"))) as avg_seconds,
                COUNT(*) as count
            FROM analysis_queue
            WHERE "organizationId" = ${orgId}
            AND "createdAt" >= ${dateRange.current.startDate}
            AND "createdAt" <= ${dateRange.current.endDate}
            AND status = 'COMPLETED'
            AND "startedAt" IS NOT NULL
            AND "completedAt" IS NOT NULL
            GROUP BY type
        `
    ]);

    // Transform status counts to object
    const statusBreakdown = { COMPLETED: 0, FAILED: 0, PENDING: 0, PROCESSING: 0, DUPLICATE: 0 };
    let totalAnalyses = 0;
    statusCounts.forEach(s => {
        statusBreakdown[s.status] = s._count.status;
        totalAnalyses += s._count.status;
    });

    // Transform type counts - aggregate by type
    const byType = {};
    typeCounts.forEach(t => {
        if (!byType[t.type]) {
            byType[t.type] = { total: 0, completed: 0, failed: 0, duplicate: 0 };
        }
        byType[t.type].total += t._count._all;
        if (t.status === 'COMPLETED') byType[t.type].completed += t._count._all;
        if (t.status === 'FAILED') byType[t.type].failed += t._count._all;
        if (t.status === 'DUPLICATE') byType[t.type].duplicate += t._count._all;
    });

    // Add processing times
    const processingTimeMap = {};
    avgProcessingTime.forEach(p => {
        processingTimeMap[p.type] = Math.round(Number(p.avg_seconds) || 0);
    });

    const typeAnalytics = Object.entries(byType).map(([type, data]) => ({
        type,
        total: data.total,
        completed: data.completed,
        failed: data.failed,
        duplicate: data.duplicate,
        successRate: (data.total - data.duplicate) > 0 
            ? Math.round((data.completed / (data.total - data.duplicate)) * 100) 
            : 0,
        avgProcessingSeconds: processingTimeMap[type] || 0
    }));

    // Calculate rates - only count finished analyses (COMPLETED + FAILED) in denominator
    // PENDING and PROCESSING should not be counted as failures
    const processableAnalyses = totalAnalyses - statusBreakdown.DUPLICATE;
    const finishedAnalyses = statusBreakdown.COMPLETED + statusBreakdown.FAILED;
    
    const successRate = finishedAnalyses > 0 
        ? Math.round((statusBreakdown.COMPLETED / finishedAnalyses) * 100)
        : null; // null when no analyses have finished yet
    const failureRate = finishedAnalyses > 0
        ? Math.round((statusBreakdown.FAILED / finishedAnalyses) * 100)
        : null; // null when no analyses have finished yet

    return {
        totalAnalyses,
        processableAnalyses,
        finishedAnalyses,
        statusBreakdown,
        successRate,
        failureRate,
        duplicateRate: totalAnalyses > 0 
            ? Math.round((statusBreakdown.DUPLICATE / totalAnalyses) * 100) 
            : 0,
        byType: typeAnalytics,
        queueHealth: {
            pending: statusBreakdown.PENDING,
            processing: statusBreakdown.PROCESSING,
            backlogStatus: statusBreakdown.PENDING > 100 ? 'high' : statusBreakdown.PENDING > 50 ? 'medium' : 'healthy'
        },
        period: dateRange.periodLabel
    };
}

// ============================================
// INTERVIEW ANALYTICS
// ============================================

export async function getInterviewAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const { jobFilter = {} } = accessFilters;

    const interviews = await prisma.interview.findMany({
        where: {
            job: {
                organizationId: orgId,
                ...jobFilter,
                deletedAt: null,
                ...(jobId && { id: parseInt(jobId) })
            },
            interviewDate: { gte: dateRange.current.startDate, lte: dateRange.current.endDate }
        },
        select: {
            id: true,
            status: true,
            interviewType: true,
            interviewDuration: true,
            interviewDate: true,
            interviewAnalysisStatus: true
        }
    });

    const previousInterviews = await prisma.interview.findMany({
        where: {
            job: {
                organizationId: orgId,
                ...jobFilter,
                deletedAt: null,
                ...(jobId && { id: parseInt(jobId) })
            },
            interviewDate: { gte: dateRange.previous.startDate, lte: dateRange.previous.endDate }
        },
        select: { id: true, status: true }
    });

    // Status breakdown
    const statusCounts = {
        SCHEDULED: interviews.filter(i => i.status === 'SCHEDULED').length,
        COMPLETED: interviews.filter(i => i.status === 'COMPLETED').length,
        CANCELLED: interviews.filter(i => i.status === 'CANCELLED').length,
        NO_SHOW: interviews.filter(i => i.status === 'NO_SHOW').length,
        RESCHEDULED: interviews.filter(i => i.status === 'RESCHEDULED').length
    };

    // Type breakdown
    const typeCounts = {
        ONLINE: interviews.filter(i => i.interviewType === 'ONLINE').length,
        PHONE: interviews.filter(i => i.interviewType === 'PHONE').length,
        IN_PERSON: interviews.filter(i => i.interviewType === 'IN_PERSON').length
    };

    const totalInterviews = interviews.length;
    const previousTotal = previousInterviews.length;
    const completionRate = totalInterviews > 0 
        ? Math.round((statusCounts.COMPLETED / totalInterviews) * 100)
        : 0;
    const noShowRate = totalInterviews > 0
        ? Math.round((statusCounts.NO_SHOW / totalInterviews) * 100)
        : 0;

    return {
        totalInterviews: {
            current: totalInterviews,
            previous: previousTotal,
            change: calculateChange(totalInterviews, previousTotal),
            trend: getTrend(calculateChange(totalInterviews, previousTotal))
        },
        statusBreakdown: statusCounts,
        typeBreakdown: typeCounts,
        completionRate,
        noShowRate,
        rescheduleRate: totalInterviews > 0 
            ? Math.round((statusCounts.RESCHEDULED / totalInterviews) * 100)
            : 0,
        avgDuration: Math.round(
            interviews.reduce((sum, i) => sum + (i.interviewDuration || 0), 0) / 
            (interviews.filter(i => i.interviewDuration).length || 1)
        ),
        period: dateRange.periodLabel
    };
}

// ============================================
// OFFER ANALYTICS
// ============================================

export async function getOfferAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const { jobFilter = {} } = accessFilters;

    const offers = await prisma.jobOffer.findMany({
        where: {
            orgId: orgId,
            createdAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate },
            // Exclude offers for deleted jobs
            job: { 
                deletedAt: null,
                ...jobFilter,
                ...(jobId && { id: parseInt(jobId) })
            }
        },
        select: {
            id: true,
            offerStatus: true,
            salary: true,
            createdAt: true,
            updatedAt: true,
            job: { select: { title: true, jobCategory: true } }
        }
    });

    const previousOffers = await prisma.jobOffer.findMany({
        where: {
            orgId: orgId,
            createdAt: { gte: dateRange.previous.startDate, lte: dateRange.previous.endDate },
            // Exclude offers for deleted jobs
            job: { 
                deletedAt: null,
                ...jobFilter,
                ...(jobId && { id: parseInt(jobId) })
            }
        },
        select: { id: true, offerStatus: true }
    });

    // Status breakdown
    const statusCounts = {
        DRAFT: offers.filter(o => o.offerStatus === 'DRAFT').length,
        SENT: offers.filter(o => o.offerStatus === 'SENT').length,
        ACCEPTED: offers.filter(o => o.offerStatus === 'ACCEPTED').length,
        DECLINED: offers.filter(o => o.offerStatus === 'DECLINED').length,
        EXPIRED: offers.filter(o => o.offerStatus === 'EXPIRED').length,
        WITHDRAWN: offers.filter(o => o.offerStatus === 'WITHDRAWN').length
    };

    const totalOffers = offers.length;
    const previousTotal = previousOffers.length;
    const sentOffers = statusCounts.SENT + statusCounts.ACCEPTED + statusCounts.DECLINED + statusCounts.EXPIRED;
    
    const acceptanceRate = sentOffers > 0 
        ? Math.round((statusCounts.ACCEPTED / sentOffers) * 100)
        : 0;
    const declineRate = sentOffers > 0
        ? Math.round((statusCounts.DECLINED / sentOffers) * 100)
        : 0;

    // Salary analysis
    const salaries = offers.filter(o => o.salary).map(o => o.salary);
    const avg = arr => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    // Response time analysis
    const responseTimes = offers
        .filter(o => ['ACCEPTED', 'DECLINED'].includes(o.offerStatus))
        .map(o => Math.ceil((new Date(o.updatedAt) - new Date(o.createdAt)) / (1000 * 60 * 60 * 24)));

    return {
        totalOffers: {
            current: totalOffers,
            previous: previousTotal,
            change: calculateChange(totalOffers, previousTotal),
            trend: getTrend(calculateChange(totalOffers, previousTotal))
        },
        statusBreakdown: statusCounts,
        acceptanceRate,
        declineRate,
        salaryAnalysis: {
            average: Math.round(avg(salaries)),
            min: salaries.length > 0 ? Math.min(...salaries) : 0,
            max: salaries.length > 0 ? Math.max(...salaries) : 0,
            offerCount: salaries.length
        },
        responseTime: {
            avgDays: Math.round(avg(responseTimes)),
            responses: responseTimes.length
        },
        period: dateRange.periodLabel
    };
}

// ============================================
// ASSESSMENT ANALYTICS
// ============================================

export async function getAssessmentAnalytics(prisma, orgId, dateRange, jobId = null, accessFilters = {}) {
    const { candidateFilter = {} } = accessFilters;

    const results = await prisma.candidateAssessmentResult.findMany({
        where: {
            candidate: {
                organizationId: orgId,
                ...candidateFilter,
                deletedAt: null,
                // Exclude candidates from deleted jobs
                job: { 
                    deletedAt: null,
                    ...(candidateFilter.job || {})
                },
                ...(jobId && { jobId: parseInt(jobId) })
            },
            createdAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate }
        },
        select: {
            id: true,
            percentage: true,
            isPassed: true,
            status: true,
            timeSpentSeconds: true,
            assessment: {
                select: { name: true, minPercentage: true }
            }
        }
    });

    const completed = results.filter(r => r.status === 'COMPLETED');
    const passed = completed.filter(r => r.isPassed);
    
    const passRate = completed.length > 0 
        ? Math.round((passed.length / completed.length) * 100)
        : 0;

    // Score distribution from config
    const scores = completed.filter(r => r.percentage).map(r => Number(r.percentage));
    const avg = arr => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const scoreDistribution = {};
    ANALYTICS.ASSESSMENT_SCORE_BUCKETS.forEach(bucket => {
        scoreDistribution[bucket.label] = scores.filter(s => s >= bucket.min && s <= bucket.max).length;
    });

    // Time analysis
    const times = completed.filter(r => r.timeSpentSeconds).map(r => r.timeSpentSeconds);
    const avgTimeMinutes = Math.round(avg(times) / 60);

    // By assessment
    const byAssessment = {};
    completed.forEach(r => {
        const name = r.assessment?.name || 'Unknown';
        if (!byAssessment[name]) {
            byAssessment[name] = { total: 0, passed: 0, scores: [] };
        }
        byAssessment[name].total++;
        if (r.isPassed) byAssessment[name].passed++;
        if (r.percentage) byAssessment[name].scores.push(Number(r.percentage));
    });

    const assessmentBreakdown = Object.entries(byAssessment).map(([name, data]) => ({
        assessmentName: name,
        totalAttempts: data.total,
        passCount: data.passed,
        passRate: data.total > 0 ? Math.round((data.passed / data.total) * 100) : 0,
        avgScore: Math.round(avg(data.scores))
    }));

    return {
        totalAttempts: results.length,
        completedAttempts: completed.length,
        completionRate: results.length > 0 
            ? Math.round((completed.length / results.length) * 100)
            : 0,
        passRate,
        averageScore: Math.round(avg(scores)),
        scoreDistribution,
        avgTimeMinutes,
        byAssessment: assessmentBreakdown,
        period: dateRange.periodLabel
    };
}

// ============================================
// JOB PERFORMANCE ANALYTICS
// ============================================

export async function getJobPerformanceAnalytics(prisma, orgId, dateRange, accessFilters = {}) {
    const { userRoles, userId } = accessFilters;
    
    let rbacCondition = Prisma.empty;
    if (userRoles && userRoles.isMember) {
        rbacCondition = Prisma.sql`AND (j.created_by = ${userId} OR j.assigned_to = ${userId})`;
    }

    // Use raw query to avoid enum validation issues with newer stage values
    // Note: The DB column is "organization" not "organization_id" (see @map in schema)
    const jobs = await prisma.$queryRaw`
        SELECT 
            j.id,
            j.title,
            j.stage::text as stage,
            j.total_opening as "totalOpening",
            j.job_category as "jobCategory",
            j.job_type as "jobType",
            j.created_at as "createdAt",
            j.closed_at as "closedAt",
            j.close_reason as "closeReason",
            (SELECT COUNT(*) FROM job_users ju 
             WHERE ju.job_id = j.id 
             AND ju.deleted_at IS NULL 
             AND ju.risk_status != 'UNKNOWN') as "applicationCount"
        FROM jobs j
        WHERE j.organization = ${orgId}
        AND j.deleted_at IS NULL
        ${rbacCondition}
        AND j.created_at >= ${dateRange.current.startDate}
        AND j.created_at <= ${dateRange.current.endDate}
    `;

    const previousJobsResult = await prisma.$queryRaw`
        SELECT COUNT(*) as count
        FROM jobs j
        WHERE j.organization = ${orgId}
        AND j.deleted_at IS NULL
        ${rbacCondition}
        AND j.created_at >= ${dateRange.previous.startDate}
        AND j.created_at <= ${dateRange.previous.endDate}
    `;
    const previousJobs = Number(previousJobsResult[0]?.count || 0);

    // Status breakdown - dynamically count all stage values found
    const statusCounts = {};
    jobs.forEach(j => {
        const stage = j.stage || 'UNKNOWN';
        statusCounts[stage] = (statusCounts[stage] || 0) + 1;
    });
    
    // Ensure common stages are present even if 0
    ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'].forEach(stage => {
        if (!(stage in statusCounts)) statusCounts[stage] = 0;
    });

    // Top performing jobs by applications
    const topJobs = jobs
        .map(j => ({
            id: Number(j.id),
            title: j.title,
            applications: Number(j.applicationCount || 0),
            openings: j.totalOpening,
            category: j.jobCategory,
            status: j.stage
        }))
        .sort((a, b) => b.applications - a.applications)
        .slice(0, ANALYTICS.TOP_JOBS_LIMIT);

    // By category
    const byCategory = {};
    jobs.forEach(j => {
        const cat = j.jobCategory || 'Uncategorized';
        if (!byCategory[cat]) {
            byCategory[cat] = { jobs: 0, applications: 0 };
        }
        byCategory[cat].jobs++;
        byCategory[cat].applications += Number(j.applicationCount || 0);
    });

    const categoryBreakdown = Object.entries(byCategory)
        .map(([category, data]) => ({
            category,
            jobCount: data.jobs,
            applicationCount: data.applications,
            avgApplicationsPerJob: data.jobs > 0 ? Math.round(data.applications / data.jobs) : 0
        }))
        .sort((a, b) => b.jobCount - a.jobCount);

    // Fill rate
    const closedJobs = jobs.filter(j => j.stage === 'CLOSED');
    const totalOpenings = jobs.reduce((sum, j) => sum + (j.totalOpening || 1), 0);

    return {
        totalJobs: {
            current: jobs.length,
            previous: previousJobs,
            change: calculateChange(jobs.length, previousJobs),
            trend: getTrend(calculateChange(jobs.length, previousJobs))
        },
        statusBreakdown: statusCounts,
        totalOpenings,
        avgApplicationsPerJob: jobs.length > 0 
            ? Math.round(jobs.reduce((sum, j) => sum + Number(j.applicationCount || 0), 0) / jobs.length)
            : 0,
        topPerformingJobs: topJobs,
        byCategory: categoryBreakdown,
        fillRate: totalOpenings > 0 
            ? Math.round((closedJobs.length / totalOpenings) * 100)
            : 0,
        period: dateRange.periodLabel
    };
}

// ============================================
// HIRING TIMELINE ANALYTICS
// ============================================

export async function getHiringTimelineAnalytics(prisma, orgId, dateRange, interval = 'day', accessFilters = {}) {
    const { candidateFilter = {} } = accessFilters;

    const candidates = await prisma.jobUser.findMany({
        where: {
            organizationId: orgId,
            ...candidateFilter,
            deletedAt: null,
            riskStatus: { not: "UNKNOWN" },
            // Exclude candidates from deleted jobs
            job: { 
                deletedAt: null,
                ...(candidateFilter.job || {})
            },
            createdAt: { gte: dateRange.current.startDate, lte: dateRange.current.endDate }
        },
        select: {
            createdAt: true,
            currentStage: true,
            updatedAt: true
        }
    });

    // Group by date interval
    const getDateKey = (date, interval) => {
        const d = new Date(date);
        switch (interval) {
            case 'day':
                return d.toISOString().split('T')[0];
            case 'week':
                const weekStart = new Date(d);
                weekStart.setDate(d.getDate() - d.getDay());
                return weekStart.toISOString().split('T')[0];
            case 'month':
                return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            default:
                return d.toISOString().split('T')[0];
        }
    };

    // Initialize timeline with all dates in range (fill zeros for missing dates)
    const timeline = {};
    
    // Generate all date keys in the range
    const generateAllDates = (startDate, endDate, interval) => {
        const dates = [];
        const current = new Date(startDate);
        const end = new Date(endDate);
        
        // Get date strings for comparison (handles timezone issues)
        const startDateStr = current.toISOString().split('T')[0];
        const endDateStr = end.toISOString().split('T')[0];
        
        while (true) {
            const currentDateStr = current.toISOString().split('T')[0];
            dates.push(getDateKey(current, interval));
            
            // Check if we've reached the end date
            if (currentDateStr >= endDateStr) {
                break;
            }
            
            // Move to next interval
            switch (interval) {
                case 'day':
                    current.setDate(current.getDate() + 1);
                    break;
                case 'week':
                    current.setDate(current.getDate() + 7);
                    break;
                case 'month':
                    current.setMonth(current.getMonth() + 1);
                    break;
            }
        }
        return dates;
    };
    
    // Initialize all dates with zeros
    const allDates = generateAllDates(dateRange.current.startDate, dateRange.current.endDate, interval);
    allDates.forEach(dateKey => {
        timeline[dateKey] = { applications: 0, hires: 0, rejections: 0 };
    });
    
    // Fill in actual data
    candidates.forEach(c => {
        const key = getDateKey(c.createdAt, interval);
        if (timeline[key]) {
            timeline[key].applications++;
        }
        
        if (c.currentStage === 'HIRING') {
            const hireKey = getDateKey(c.updatedAt, interval);
            if (timeline[hireKey]) {
                timeline[hireKey].hires++;
            }
        }
        
        if (c.currentStage === 'REJECTED') {
            const rejectKey = getDateKey(c.updatedAt, interval);
            if (timeline[rejectKey]) {
                timeline[rejectKey].rejections++;
            }
        }
    });

    const sortedTimeline = Object.entries(timeline)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => ({
            date,
            ...data,
            conversionRate: data.applications > 0 
                ? Math.round((data.hires / data.applications) * 100 * 10) / 10
                : 0
        }));

    return {
        timeline: sortedTimeline,
        interval,
        summary: {
            totalApplications: candidates.length,
            totalHires: candidates.filter(c => c.currentStage === 'HIRING').length,
            totalRejections: candidates.filter(c => c.currentStage === 'REJECTED').length,
            overallConversionRate: candidates.length > 0
                ? Math.round((candidates.filter(c => c.currentStage === 'HIRING').length / candidates.length) * 100 * 10) / 10
                : 0
        },
        period: dateRange.periodLabel
    };
}

// ============================================
// EXECUTIVE SUMMARY
// ============================================

export async function getExecutiveSummary(prisma, orgId, dateRange, accessFilters = {}) {
    const [funnel, timeToHire, quality, jobs, interviews, offers] = await Promise.all([
        getRecruitmentFunnel(prisma, orgId, dateRange, null, accessFilters),
        getTimeToHireAnalytics(prisma, orgId, dateRange, null, accessFilters),
        getCandidateQualityAnalytics(prisma, orgId, dateRange, null, accessFilters),
        getJobPerformanceAnalytics(prisma, orgId, dateRange, accessFilters),
        getInterviewAnalytics(prisma, orgId, dateRange, null, accessFilters),
        getOfferAnalytics(prisma, orgId, dateRange, null, accessFilters)
    ]);

    return {
        period: dateRange.periodLabel,
        periodDays: dateRange.periodDays,
        keyMetrics: {
            totalCandidates: {
                value: funnel.totalCandidates,
                change: funnel.totalChange,
                trend: getTrend(funnel.totalChange)
            },
            totalHires: timeToHire.totalHires,
            avgTimeToHire: timeToHire.averageTimeToHire,
            activeJobs: jobs.statusBreakdown.PUBLISHED,
            interviewCompletionRate: interviews.completionRate,
            offerAcceptanceRate: offers.acceptanceRate
        },
        funnelSummary: funnel.funnel.slice(0, 5),
        topIssues: [
            interviews.noShowRate > 10
                ? `High interview no-show rate: ${interviews.noShowRate}%`
                : null,
            offers.declineRate > 30
                ? `High offer decline rate: ${offers.declineRate}%`
                : null
        ].filter(Boolean),
        recommendations: generateRecommendations(funnel, timeToHire, quality, interviews, offers)
    };
}

function generateRecommendations(funnel, timeToHire, quality, interviews, offers) {
    const recommendations = [];
    const thresholds = ANALYTICS.THRESHOLDS;
    
    // Funnel recommendations
    if (funnel.dropOffAnalysis.length > 0) {
        const worstDropOff = funnel.dropOffAnalysis.reduce((max, d) => 
            d.dropOffRate > max.dropOffRate ? d : max, funnel.dropOffAnalysis[0]);
        if (worstDropOff.dropOffRate > thresholds.DROP_OFF_RATE_WARNING) {
            recommendations.push({
                area: 'Funnel Optimization',
                issue: `${worstDropOff.dropOffRate}% drop-off from ${worstDropOff.from} to ${worstDropOff.to}`,
                suggestion: `Review ${worstDropOff.from} criteria and ${worstDropOff.to} process efficiency`
            });
        }
    }
    
    // Time-to-hire recommendations
    if (timeToHire.averageTimeToHire.current > thresholds.TIME_TO_HIRE_WARNING) {
        recommendations.push({
            area: 'Time-to-Hire',
            issue: `Average time-to-hire is ${timeToHire.averageTimeToHire.current} days`,
            suggestion: 'Identify bottleneck stages and streamline approval processes'
        });
    }
    
    // Quality recommendations
    if (quality.qualityIndicators.highQualityPercentage < thresholds.HIGH_QUALITY_MIN) {
        recommendations.push({
            area: 'Candidate Quality',
            issue: `Only ${quality.qualityIndicators.highQualityPercentage}% high-quality candidates`,
            suggestion: 'Review job postings and sourcing channels to attract better candidates'
        });
    }
    
    // Interview recommendations
    if (interviews.noShowRate > thresholds.NO_SHOW_RATE_WARNING) {
        recommendations.push({
            area: 'Interviews',
            issue: `${interviews.noShowRate}% interview no-show rate`,
            suggestion: 'Implement interview reminders and confirmation workflows'
        });
    }
    
    // Offer recommendations
    if (offers.declineRate > thresholds.OFFER_DECLINE_RATE_WARNING) {
        recommendations.push({
            area: 'Offers',
            issue: `${offers.declineRate}% offer decline rate`,
            suggestion: 'Review compensation competitiveness and candidate experience'
        });
    }
    
    return recommendations;
}

export default {
    parsePeriodToDateRange,
    getIntervalForPeriod,
    getRecruitmentFunnel,
    getTimeToHireAnalytics,
    getStageDurationAnalytics,
    getCandidateQualityAnalytics,
    getAIPerformanceAnalytics,
    getInterviewAnalytics,
    getOfferAnalytics,
    getAssessmentAnalytics,
    getJobPerformanceAnalytics,
    getHiringTimelineAnalytics,
    getExecutiveSummary
};
