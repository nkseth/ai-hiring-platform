import {
  logAnalyticsRequest,
  logAnalyticsResponse,
  calculatePercentageChange,
  getTrend,
  getDateRange,
  buildJobFilter,
  buildCandidateFilter
} from '../helpers.js';
import { withStatisticsCache, withRecentActivityCache } from '../../../services/analytics/cachedOverviewService.js';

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
 * Computes overview statistics (uncached data assembly) — kept separate from
 * the route handler so date validation (which needs `reply`) runs on every
 * request while this part sits behind withStatisticsCache.
 */
async function computeStatistics(fastify, { orgId, userId, userRoles, jobIdNum, period, from, startDate, endDate, previousStartDate, previousEndDate }) {
  const orgCheck = await fastify.prisma.organizations.findUnique({
    where: { id: orgId },
    select: { id: true, name: true, createdBy: true }
  });

  // Build base where clauses with optional jobId filter and RBAC
  const rbacJobFilter = buildJobFilter(orgId, userId, userRoles);
  const baseJobWhere = {
    ...rbacJobFilter,
    deletedAt: null,
    ...(jobIdNum && { id: jobIdNum })
  };

  const rbacCandidateFilter = buildCandidateFilter(orgId, userId, userRoles);
  const baseCandidateWhere = {
    ...rbacCandidateFilter,
    deletedAt: null,
    riskStatus: { not: "UNKNOWN" },
    // Exclude candidates from deleted jobs and merge RBAC job filters
    job: {
      deletedAt: null,
      ...(rbacCandidateFilter.job || {})
    },
    ...(jobIdNum && { jobId: jobIdNum })
  };

  const [
    totalJobsPosted,
    sampleJobs,
    jobsPreviousPeriod,
    jobsCurrentPeriod,
    candidatesCurrentPeriod,
    candidatesPreviousPeriod,
    totalActiveJobs,
    activeJobsPreviousPeriod,
    totalJobs,
    totalCandidates,
    prevTotalJobs,
    prevTotalCandidates,
    activeJobsCurrentPeriod
  ] = await Promise.all([
    fastify.prisma.jobs.count({
      where: baseJobWhere,
    }),

    fastify.prisma.jobs.findMany({
      where: baseJobWhere,
      select: { id: true, title: true, createdAt: true, stage: true },
      take: 5
    }),

    fastify.prisma.jobs.count({
      where: {
        ...baseJobWhere,
        createdAt: { gte: previousStartDate, lt: previousEndDate },
      },
    }),

    fastify.prisma.jobs.count({
      where: {
        ...baseJobWhere,
        createdAt: { gte: startDate, lte: endDate },
      },
    }),

    fastify.prisma.jobUser.count({
      where: {
        ...baseCandidateWhere,
        createdAt: { gte: startDate, lte: endDate },
      },
    }),

    fastify.prisma.jobUser.count({
      where: {
        ...baseCandidateWhere,
        createdAt: { gte: previousStartDate, lt: previousEndDate },
      },
    }),

    fastify.prisma.jobs.count({
      where: {
        ...baseJobWhere,
        stage: "PUBLISHED",
      },
    }),

    fastify.prisma.jobs.count({
      where: {
        ...baseJobWhere,
        stage: "PUBLISHED",
        createdAt: { gte: previousStartDate, lt: previousEndDate },
      },
    }),

    fastify.prisma.jobs.count({
      where: { ...baseJobWhere, stage: "PUBLISHED" },
    }),

    fastify.prisma.jobUser.count({
      where: baseCandidateWhere,
    }),

    fastify.prisma.jobs.count({
      where: {
        ...baseJobWhere,
        stage: "PUBLISHED",
        createdAt: { lt: previousEndDate }
      },
    }),

    fastify.prisma.jobUser.count({
      where: {
        ...baseCandidateWhere,
        createdAt: { lt: previousEndDate }
      },
    }),

    fastify.prisma.jobs.count({
      where: {
        ...baseJobWhere,
        stage: "PUBLISHED",
        createdAt: { gte: startDate, lte: endDate },
      },
    })
  ]);

  const currentRatio = totalJobs > 0 ? ((totalCandidates / totalJobs) * 100) : 0;
  const previousRatio = prevTotalJobs > 0 ? ((prevTotalCandidates / prevTotalJobs) * 100) : 0;

  const jobsChange = calculatePercentageChange(jobsCurrentPeriod, jobsPreviousPeriod);
  const candidatesChange = calculatePercentageChange(candidatesCurrentPeriod, candidatesPreviousPeriod);
  const activeJobsChange = calculatePercentageChange(activeJobsCurrentPeriod, activeJobsPreviousPeriod);
  const ratioChange = calculatePercentageChange(currentRatio, previousRatio);

  return {
    organizationId: orgId,
    organizationName: orgCheck?.name,
    ...(from ? {
      from: startDate.toISOString().split('T')[0],
      to: endDate.toISOString().split('T')[0]
    } : { period: period }),
    ...(jobIdNum && { jobId: jobIdNum }),

    totalJobsPosted: {
      current: jobsCurrentPeriod,
      previousPeriod: jobsPreviousPeriod,
      percentageChange: parseFloat(jobsChange),
      trend: getTrend(jobsChange),
    },
    newCandidates: {
      current: candidatesCurrentPeriod,
      previousPeriod: candidatesPreviousPeriod,
      percentageChange: parseFloat(candidatesChange),
      trend: getTrend(candidatesChange),
    },
    activeJobs: {
      current: totalActiveJobs,
      previousPeriod: activeJobsPreviousPeriod,
      percentageChange: parseFloat(activeJobsChange),
      trend: getTrend(activeJobsChange),
    },
    jobCandidateRatio: {
      current: parseFloat(currentRatio.toFixed(1)),
      previousPeriod: parseFloat(previousRatio.toFixed(1)),
      percentageChange: parseFloat(ratioChange),
      trend: getTrend(ratioChange),
    },
  };
}

/**
 * Builds the recent-activity feed (uncached data assembly), wrapped by
 * withRecentActivityCache in the route handler below.
 */
async function computeRecentActivity(fastify, { orgId, userId, userRoles, limit, type }) {
  const rbacCandidateFilter = buildCandidateFilter(orgId, userId, userRoles);

  const whereClause = {
    ...rbacCandidateFilter,
    deletedAt: null,
    riskStatus: { not: "UNKNOWN" },
    job: {
      deletedAt: null,
      ...(rbacCandidateFilter.job || {})
    }
  };

  const recentCandidates = await fastify.prisma.jobUser.findMany({
    where: whereClause,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      name: true,
      email: true,
      currentStage: true,
      updatedAt: true,
      job: {
        select: {
          id: true,
          title: true,
          jobCategory: true,
          location: true,
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
    take: parseInt(limit),
  });

  const activityData = recentCandidates.map(candidate => {
    let activityType = 'new_application';
    let action = 'Application submitted';
    let description = `Applied for ${candidate.job.title}`;

    switch (candidate.currentStage) {
      case 'SCREENING':
        activityType = 'screening';
        action = 'Application reviewed';
        description = `Application reviewed for ${candidate.job.title}`;
        break;
      case 'ASSESSMENT':
        activityType = 'assessment';
        action = 'Assessment completed';
        description = `Assessment completed for ${candidate.job.title}`;
        break;
      case 'INTERVIEW':
        activityType = 'interview_scheduled';
        action = 'Interview completed';
        description = `Interview completed for ${candidate.job.title}`;
        break;
      case 'OFFER':
        activityType = 'offer_extended';
        action = 'Offer extended';
        description = `Offer extended for ${candidate.job.title}`;
        break;
      case 'HIRING':
        activityType = 'hire_completed';
        action = 'Hired';
        description = `Hired for ${candidate.job.title}`;
        break;
      default:
        activityType = 'new_application';
        action = 'Application submitted';
        description = `Applied for ${candidate.job.title}`;
    }

    const now = new Date();
    const activityTime = new Date(candidate.updatedAt);
    const diffMs = now - activityTime;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    let timeAgo;
    if (diffHours < 1) {
      timeAgo = 'Just now';
    } else if (diffHours < 24) {
      timeAgo = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      timeAgo = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    }

    let candidateName = '';
    if (candidate.firstName && candidate.lastName) {
      candidateName = `${candidate.firstName} ${candidate.lastName}`;
    } else if (candidate.name) {
      candidateName = candidate.name;
    } else if (candidate.firstName) {
      candidateName = candidate.firstName;
    } else {
      candidateName = candidate.email.split('@')[0];
    }

    return {
      id: candidate.id.toString(),
      type: activityType,
      candidateName: candidateName,
      candidateEmail: candidate.email,
      candidateAvatar: null,
      jobTitle: candidate.job.title,
      jobRole: candidate.job.title,
      department: candidate.job.jobCategory,
      action: action,
      timestamp: candidate.updatedAt.toISOString(),
      timeAgo: timeAgo,
      description,
    };
  });

  const filteredData = type
    ? activityData.filter(activity => activity.type === type)
    : activityData;

  const hasMore = recentCandidates.length === parseInt(limit);

  const orgInfo = await fastify.prisma.organizations.findUnique({
    where: { id: orgId },
    select: { name: true }
  });

  return {
    organizationId: orgId,
    organizationName: orgInfo?.name,
    data: filteredData,
    hasMore,
  };
}

export function registerOverviewRoutes(fastify) {
  // Dashboard Overview Statistics - Main dashboard cards
  fastify.get(
    "/overview/statistics",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      logAnalyticsRequest(request, "/overview/statistics");

      try {
        const { period = "30d", from, to, jobId } = request.query;
        const orgId = request.user.currentOrganizationId;
        const userId = request.user.id;
        const userRoles = request.userRoles;

        // If jobId is provided, validate it belongs to the organization
        if (jobId) {
          const jobIdNum = parseInt(jobId);
          if (isNaN(jobIdNum) || jobIdNum <= 0) {
            return reply.status(400).send({
              success: false,
              error: 'Invalid jobId. Must be a positive integer.'
            });
          }

          // Use RBAC filter to check if user has access to this job
          const jobAccessFilter = buildJobFilter(orgId, userId, userRoles);

          const jobExists = await fastify.prisma.jobs.findFirst({
            where: {
              ...jobAccessFilter,
              id: jobIdNum,
              deletedAt: null
            },
            select: { id: true, title: true }
          });

          if (!jobExists) {
            return reply.status(404).send({
              success: false,
              error: 'Job not found or you do not have permission to view it.'
            });
          }

        }

        const jobIdNum = jobId ? parseInt(jobId) : null;

        // Get organization timezone for date calculations
        const timezone = await getOrgTimezone(fastify.prisma, orgId);

        // Handle date range - either from explicit from/to or from period.
        // Validation stays here (not inside the cached fetch) so bad input
        // always returns a proper 400, even mid-TTL.
        let startDate, endDate, periodLength;

        if (from && to) {
          try {
            startDate = new Date(from + 'T00:00:00.000Z');
            endDate = new Date(to + 'T23:59:59.999Z');

            if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
              return reply.status(400).send({
                success: false,
                error: "Invalid date format. Use YYYY-MM-DD format."
              });
            }

            if (startDate > endDate) {
              return reply.status(400).send({
                success: false,
                error: "Invalid date range: 'from' date must be before 'to' date"
              });
            }

            // Limit to 90 days max
            const daysDifference = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
            if (daysDifference > 90) {
              return reply.status(400).send({
                success: false,
                error: "Date range exceeds maximum allowed period of 90 days"
              });
            }

            // Adjust future dates to today (UTC)
            const now = new Date();
            const startOfTodayUTC = new Date(Date.UTC(
              now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0
            ));
            const endOfTodayUTC = new Date(Date.UTC(
              now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999
            ));

            if (startDate > endOfTodayUTC) startDate = new Date(startOfTodayUTC);
            if (endDate > endOfTodayUTC) endDate = new Date(endOfTodayUTC);
            if (startDate > endDate) startDate = new Date(endDate);

            periodLength = endDate.getTime() - startDate.getTime();
          } catch (error) {
            return reply.status(400).send({
              success: false,
              error: "Invalid date format. Use YYYY-MM-DD format."
            });
          }
        } else {
          // Use period-based calculation
          const dateRange = getDateRange(period, timezone);
          startDate = dateRange.startDate;
          endDate = dateRange.endDate;
          periodLength = endDate.getTime() - startDate.getTime();
        }

        const previousStartDate = new Date(startDate.getTime() - periodLength);
        const previousEndDate = startDate;

        const responseData = await withStatisticsCache(
          orgId,
          userId,
          { period, from, to, jobId: jobIdNum },
          () => computeStatistics(fastify, {
            orgId, userId, userRoles, jobIdNum, period, from,
            startDate, endDate, previousStartDate, previousEndDate
          })
        );

        const periodLabel = from && to ? `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}` : period;
        logAnalyticsResponse("/overview/statistics", 200, `orgId=${orgId}, period=${periodLabel}`);

        return reply.send(responseData);

      } catch (error) {
        fastify.log.error("Error fetching overview statistics:", error);
        logAnalyticsResponse("/overview/statistics", 500, error.message);
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch overview statistics",
        });
      }
    }
  );

  // Daily Application Metrics - For Bar Chart
  // Reads from the analytics_daily_stage_stats rollup table (populated by the
  // analytics-rollup worker, see services/analytics/dailyRollupService.js)
  // instead of scanning level_attempts directly — keeps this endpoint fast
  // and O(days) regardless of how many attempts have ever been created.
  fastify.get(
    "/overview/daily-metrics",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      logAnalyticsRequest(request, "/overview/daily-metrics");

      try {
        const {
          days = 30,
          from,
          to,
          startDate: legacyStartDate,
          endDate: legacyEndDate,
          jobId
        } = request.query;
        const orgId = request.user.currentOrganizationId;
        const userId = request.user.id;
        const userRoles = request.userRoles;

        // If jobId is provided, validate it belongs to the organization
        if (jobId) {
          const jobIdNum = parseInt(jobId);
          if (isNaN(jobIdNum) || jobIdNum <= 0) {
            return reply.status(400).send({
              success: false,
              error: 'Invalid jobId. Must be a positive integer.'
            });
          }

          const jobAccessFilter = buildJobFilter(orgId, userId, userRoles);
          const jobExists = await fastify.prisma.jobs.findFirst({
            where: {
              ...jobAccessFilter,
              id: jobIdNum,
              deletedAt: null
            },
            select: { id: true, title: true }
          });

          if (!jobExists) {
            return reply.status(404).send({
              success: false,
              error: 'Job not found or you do not have permission to view it.'
            });
          }
        }

        let startDate, endDate;

        if (from && to) {
          try {
            startDate = new Date(from + 'T00:00:00.000Z');
            endDate = new Date(to + 'T23:59:59.999Z');

            if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
              logAnalyticsResponse("/overview/daily-metrics", 400, "Invalid date format");
              return reply.status(400).send({
                error: true,
                message: "Invalid date format. Use YYYY-MM-DD format.",
                code: "INVALID_DATE_FORMAT"
              });
            }

            if (startDate > endDate) {
              logAnalyticsResponse("/overview/daily-metrics", 400, "Invalid date range");
              return reply.status(400).send({
                error: true,
                message: "Invalid date range: 'from' date must be before 'to' date",
                code: "INVALID_DATE_RANGE"
              });
            }

            const daysDifference = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
            if (daysDifference > 90) {
              logAnalyticsResponse("/overview/daily-metrics", 400, "Range too large");
              return reply.status(400).send({
                error: true,
                message: "Date range exceeds maximum allowed period of 90 days",
                code: "RANGE_TOO_LARGE"
              });
            }

            const today = new Date();
            today.setHours(23, 59, 59, 999);

            if (startDate > today) {
              startDate = new Date(today);
              startDate.setHours(0, 0, 0, 0);
            }

            if (endDate > today) {
              endDate = new Date(today);
              endDate.setHours(23, 59, 59, 999);
            }

            if (startDate > endDate) {
              const orgInfo = await fastify.prisma.organizations.findUnique({
                where: { id: orgId },
                select: { name: true }
              });

              logAnalyticsResponse("/overview/daily-metrics", 200,
                `orgId=${orgId}, future dates adjusted, empty data returned`);

              return reply.send({
                organizationId: orgId,
                organizationName: orgInfo?.name || "Unknown Organization",
                period: `${from} to ${to}`,
                data: []
              });
            }

          } catch (error) {
            logAnalyticsResponse("/overview/daily-metrics", 400, "Date parsing error");
            return reply.status(400).send({
              error: true,
              message: "Invalid date format. Use YYYY-MM-DD format.",
              code: "INVALID_DATE_FORMAT"
            });
          }
        }
        else if (legacyStartDate && legacyEndDate) {
          startDate = new Date(legacyStartDate + 'T00:00:00.000Z');
          endDate = new Date(legacyEndDate + 'T23:59:59.999Z');
        }
        else {
          const now = new Date();
          endDate = new Date(now);
          endDate.setHours(23, 59, 59, 999);
          startDate = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
          startDate.setHours(0, 0, 0, 0);
        }

        const overallStart = new Date(startDate);
        overallStart.setHours(0, 0, 0, 0);
        const overallEnd = new Date(endDate);
        overallEnd.setHours(23, 59, 59, 999);

        const jobIdNum = jobId ? parseInt(jobId) : null;

        // Resolve the RBAC-visible job-id list once (jobs table is small and
        // already indexed on [organizationId, stage]) instead of re-deriving
        // candidate-level scope per attempt row.
        const rbacJobFilter = buildJobFilter(orgId, userId, userRoles);
        const visibleJobs = await fastify.prisma.jobs.findMany({
          where: {
            ...rbacJobFilter,
            deletedAt: null,
            ...(jobIdNum && { id: jobIdNum })
          },
          select: { id: true }
        });
        const visibleJobIds = visibleJobs.map(j => j.id);

        const stats = {
          SOURCING: { completed: 0, failed: 0, rescheduled: 0 },
          SCREENING: { completed: 0, failed: 0, rescheduled: 0 },
          ASSESSMENT: { completed: 0, failed: 0, rescheduled: 0 },
          INTERVIEW: { completed: 0, failed: 0, rescheduled: 0 },
          OFFER: { completed: 0, failed: 0, rescheduled: 0 },
          HIRING: { completed: 0, failed: 0, rescheduled: 0 }
        };

        if (visibleJobIds.length > 0) {
          const rolledUp = await fastify.prisma.analyticsDailyStageStats.groupBy({
            by: ['stageType', 'status'],
            where: {
              organizationId: orgId,
              jobId: { in: visibleJobIds },
              date: { gte: overallStart, lte: overallEnd }
            },
            _sum: { count: true }
          });

          rolledUp.forEach(row => {
            const bucket = stats[row.stageType];
            if (!bucket) return;
            const count = row._sum.count || 0;
            if (row.status === 'COMPLETED') bucket.completed += count;
            else if (row.status === 'FAILED') bucket.failed += count;
            else if (row.status === 'RESCHEDULED') bucket.rescheduled += count;
          });
        }

        const orgInfo = await fastify.prisma.organizations.findUnique({
          where: { id: orgId },
          select: { name: true }
        });

        const formattedStartDate = startDate.toISOString().split('T')[0];
        const formattedEndDate = endDate.toISOString().split('T')[0];
        const periodString = `${formattedStartDate} to ${formattedEndDate}`;

        logAnalyticsResponse("/overview/daily-metrics", 200,
          `orgId=${orgId}, period=${periodString}`);

        return reply.send({
          organizationId: orgId,
          organizationName: orgInfo?.name || "Unknown Organization",
          period: periodString,
          ...(jobIdNum && { jobId: jobIdNum }),
          stageAttempts: {
            sourcingAttempts: stats.SOURCING,
            screeningAttempts: stats.SCREENING,
            assessmentAttempts: stats.ASSESSMENT,
            interviewAttempts: stats.INTERVIEW,
            offerAttempts: stats.OFFER,
            hiringAttempts: stats.HIRING
          }
        });

      } catch (error) {
        fastify.log.error("Error fetching daily metrics:", error);
        logAnalyticsResponse("/overview/daily-metrics", 500, error.message);
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch daily metrics",
        });
      }
    }
  );

  // Recent Activity Feed
  fastify.get(
    "/overview/recent-activity",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      logAnalyticsRequest(request, "/overview/recent-activity");

      try {
        const { limit = 5, type } = request.query;
        const orgId = request.user.currentOrganizationId;
        const userId = request.user.id;
        const userRoles = request.userRoles;

        const responseData = await withRecentActivityCache(
          orgId,
          userId,
          { limit, type },
          () => computeRecentActivity(fastify, { orgId, userId, userRoles, limit, type })
        );

        logAnalyticsResponse("/overview/recent-activity", 200, `orgId=${orgId}, limit=${limit}`);
        return reply.send(responseData);

      } catch (error) {
        fastify.log.error("Error fetching recent activity:", error);
        logAnalyticsResponse("/overview/recent-activity", 500, error.message);
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch recent activity",
        });
      }
    }
  );
}
