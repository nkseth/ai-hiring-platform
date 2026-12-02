/**
 * Fairness Audit Service
 * 
 * Provides functionality for logging and checking AI screening fairness metrics
 * per compliance requirements. Tracks demographic groups and triggers alerts
 * when thresholds are exceeded.
 * 
 * Key features:
 * - Log fairness metrics with pseudonymized candidate identifiers
 * - Check thresholds for demographic parity
 * - Generate fairness reports by job and date range
 */

import prisma from "../../lib/prisma.js";
import { getLogger } from '../logging/logger.js';
const logger = getLogger('compliance', 'fairnessAuditService');

/**
 * Log fairness metrics for a candidate assessment
 * 
 * @param {Object} params - Parameters object
 * @param {number} params.jobId - The job ID
 * @param {string} params.candidateCohort - Pseudonymized group identifier
 * @param {string} params.demographicGroup - demographic group (gender, ethnicity, age, disability, religion)
 * @param {number} params.score - Assessment score
 * @param {Object} params.scoreBreakdown - Detailed score breakdown
 * @param {string} params.assessmentType - Type of assessment
 * @returns {Promise<Object>} Created fairness audit record
 */
export async function logFairnessMetrics({ jobId, candidateCohort, demographicGroup, score, scoreBreakdown, assessmentType }) {
  try {
    const record = await prisma.assessmentFairnessAudit.create({
      data: {
        jobId,
        candidateCohort,
        demographicGroup,
        score,
        scoreBreakdown,
        assessmentType,
        timestamp: new Date(),
      },
    });
    
    return {
      success: true,
      data: record,
    };
  } catch (error) {
    logger.error("[FairnessAudit] Error logging fairness metrics:", error);
    throw error;
  }
}

/**
 * Check if any demographic group falls below the threshold
 * 
 * Compares each demographic group's average score against the overall average.
 * Triggers alert if any group falls more than threshold below the average.
 * 
 * @param {Object} params - Parameters object
 * @param {number} params.jobId - The job ID to check
 * @param {number} params.threshold - Threshold percentage (default 0.15 = 15%)
 * @returns {Promise<Object>} Threshold check results with alerts if any
 */
export async function checkThreshold({ jobId, threshold = 0.15 }) {
  try {
    // Get all records for this job
    const records = await prisma.assessmentFairnessAudit.findMany({
      where: { jobId },
      select: {
        demographicGroup: true,
        score: true,
      },
    });

    if (records.length === 0) {
      return {
        success: true,
        hasEnoughData: false,
        alerts: [],
        message: "No data available for threshold check",
      };
    }

    // Calculate overall average
    const totalScore = records.reduce((sum, r) => sum + parseFloat(r.score), 0);
    const overallAverage = totalScore / records.length;

    // Calculate average per demographic group
    const groupScores = {};
    records.forEach((record) => {
      const group = record.demographicGroup;
      if (!groupScores[group]) {
        groupScores[group] = { total: 0, count: 0 };
      }
      groupScores[group].total += parseFloat(record.score);
      groupScores[group].count += 1;
    });

    const groupAverages = Object.entries(groupScores).map(([group, data]) => ({
      group,
      average: data.total / data.count,
      count: data.count,
      deviation: (overallAverage - (data.total / data.count)) / overallAverage,
    }));

    // Check for groups below threshold
    const alerts = groupAverages
      .filter((g) => g.deviation > threshold)
      .map((g) => ({
        group: g.group,
        averageScore: g.average,
        overallAverage,
        deviation: g.deviation,
        threshold,
        message: `Demographic group '${g.group}' falls ${(g.deviation * 100).toFixed(1)}% below average (threshold: ${threshold * 100}%)`,
      }));

    return {
      success: true,
      hasEnoughData: true,
      overallAverage,
      threshold,
      groupAverages,
      alerts,
      totalRecords: records.length,
    };
  } catch (error) {
    logger.error("[FairnessAudit] Error checking threshold:", error);
    throw error;
  }
}

/**
 * Get fairness report for a job within a date range
 * 
 * @param {Object} params - Parameters object
 * @param {number} params.jobId - The job ID
 * @param {Date} params.startDate - Start date for report
 * @param {Date} params.endDate - End date for report
 * @returns {Promise<Object>} Fairness report with aggregate metrics
 */
export async function getFairnessReport({ jobId, startDate, endDate }) {
  try {
    const where = {
      jobId,
    };

    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp.gte = startDate;
      if (endDate) where.timestamp.lte = endDate;
    }

    const records = await prisma.assessmentFairnessAudit.findMany({
      where,
      orderBy: { timestamp: "desc" },
    });

    if (records.length === 0) {
      return {
        success: true,
        totalRecords: 0,
        metrics: [],
        message: "No fairness data found for the specified criteria",
      };
    }

    // Aggregate by demographic group
    const groupMetrics = {};
    records.forEach((record) => {
      const group = record.demographicGroup;
      if (!groupMetrics[group]) {
        groupMetrics[group] = {
          group,
          totalScore: 0,
          count: 0,
          assessmentTypes: new Set(),
        };
      }
      groupMetrics[group].totalScore += parseFloat(record.score);
      groupMetrics[group].count += 1;
      groupMetrics[group].assessmentTypes.add(record.assessmentType);
    });

    const metrics = Object.values(groupMetrics).map((m) => ({
      demographicGroup: m.group,
      count: m.count,
      averageScore: parseFloat((m.totalScore / m.count).toFixed(2)),
      assessmentTypes: Array.from(m.assessmentTypes),
    }));

    // Overall statistics
    const totalScore = records.reduce((sum, r) => sum + parseFloat(r.score), 0);
    const overallAverage = totalScore / records.length;

    return {
      success: true,
      totalRecords: records.length,
      jobId,
      dateRange: {
        start: startDate || "beginning",
        end: endDate || "present",
      },
      overallAverage: parseFloat(overallAverage.toFixed(2)),
      metrics,
    };
  } catch (error) {
    logger.error("[FairnessAudit] Error generating fairness report:", error);
    throw error;
  }
}

export default {
  logFairnessMetrics,
  checkThreshold,
  getFairnessReport,
};
