// ============================================
// LOGGING UTILITIES
// ============================================

// Logging utility for analytics endpoints
export function logAnalyticsRequest(request, endpoint) {
  const user = request.user
    ? `userId=${request.user.id}, orgId=${request.user.currentOrganizationId}, role=${JSON.stringify(request.userRoles || {})}`
    : "anonymous";
  console.info(
    `[ANALYTICS REQUEST] ${endpoint} | ${user} | ${new Date().toISOString()}`
  );
}

export function logAnalyticsResponse(endpoint, status, extra = "") {
  console.info(
    `[ANALYTICS RESPONSE] ${endpoint} | status=${status} | ${extra} | ${new Date().toISOString()}`
  );
}

// ============================================
// ROLE-BASED ACCESS CONTROL HELPERS
// ============================================

/**
 * Build Prisma where clause for Jobs based on RBAC data scope.
 * @param {number} orgId - Organization ID
 * @param {number} userId - Current user ID
 * @param {object} userRoles - Legacy roles (isCreator, isMaintainer, isMember)
 * @param {string} [dataScope] - RBAC scope: 'all' or 'own'. When provided, takes priority over legacy roles.
 */
export function buildJobFilter(orgId, userId, userRoles, dataScope) {
  const baseWhere = {
    organizationId: orgId,
    deletedAt: null
  };

  // If RBAC scope is provided, use it
  if (dataScope === 'all') {
    return baseWhere;
  }
  if (dataScope === 'own') {
    return {
      ...baseWhere,
      OR: [
        { createdBy: userId },
        { assignedTo: userId }
      ]
    };
  }

  // Legacy fallback: Creator or Maintainer see all jobs
  if (userRoles?.isCreator || userRoles?.isMaintainer) {
    return baseWhere;
  }

  // Legacy fallback: Member sees only their own jobs
  if (userRoles?.isMember) {
    return {
      ...baseWhere,
      OR: [
        { createdBy: userId },
        { assignedTo: userId }
      ]
    };
  }

  // Fallback (should not happen if auth middleware works)
  return { ...baseWhere, id: -1 };
}

/**
 * Build Prisma where clause for Candidates (JobUser) based on RBAC data scope.
 * @param {number} orgId - Organization ID
 * @param {number} userId - Current user ID
 * @param {object} userRoles - Legacy roles (isCreator, isMaintainer, isMember)
 * @param {string} [dataScope] - RBAC scope: 'all' or 'own'. When provided, takes priority over legacy roles.
 */
export function buildCandidateFilter(orgId, userId, userRoles, dataScope) {
  const baseWhere = {
    organizationId: orgId,
    deletedAt: null,
    riskStatus: { not: "UNKNOWN" },
    job: { deletedAt: null }
  };

  // If RBAC scope is provided, use it
  if (dataScope === 'all') {
    return baseWhere;
  }
  if (dataScope === 'own') {
    return {
      ...baseWhere,
      job: {
        deletedAt: null,
        OR: [
          { createdBy: userId },
          { assignedTo: userId }
        ]
      }
    };
  }

  // Legacy fallback: Creator or Maintainer see all candidates
  if (userRoles?.isCreator || userRoles?.isMaintainer) {
    return baseWhere;
  }

  // Legacy fallback: Member sees only candidates for their own jobs
  if (userRoles?.isMember) {
    return {
      ...baseWhere,
      job: {
        deletedAt: null,
        OR: [
          { createdBy: userId },
          { assignedTo: userId }
        ]
      }
    };
  }

  // Fallback
  return { ...baseWhere, id: -1 };
}

// Helper function to calculate percentage change
export function calculatePercentageChange(current, previous) {
  if (previous === 0) return current > 0 ? "100.0" : "0.0";
  return (((current - previous) / previous) * 100).toFixed(1);
}

// Helper function to determine trend direction
export function getTrend(change) {
  const changeNum = parseFloat(change);
  if (changeNum > 0) return "up";
  if (changeNum < 0) return "down";
  return "neutral";
}

// Helper function to get date ranges based on period
export function getDateRange(period, timezone = 'UTC') {
  // Get today's date in organization's timezone
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  
  const todayStr = formatter.format(new Date());
  const [year, month, day] = todayStr.split('-').map(Number);
  
  // Create dates at UTC boundaries for the timezone-adjusted dates
  const endDate = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
  let startDate;

  switch (period) {
    case "7d":
      startDate = new Date(Date.UTC(year, month - 1, day - 6, 0, 0, 0, 0));
      break;
    case "30d":
      startDate = new Date(Date.UTC(year, month - 1, day - 29, 0, 0, 0, 0));
      break;
    case "90d":
      startDate = new Date(Date.UTC(year, month - 1, day - 89, 0, 0, 0, 0));
      break;
    case "1y":
      startDate = new Date(Date.UTC(year - 1, month - 1, day, 0, 0, 0, 0));
      break;
    default:
      startDate = new Date(Date.UTC(year, month - 1, day - 29, 0, 0, 0, 0));
  }

  return { startDate, endDate };
}