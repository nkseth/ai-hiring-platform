/**
 * Fairness Audit API Routes
 * 
 * Provides REST endpoints for AI screening fairness compliance:
 * - POST /compliance/fairness/audit - Log fairness metrics
 * - GET /compliance/fairness/metrics - Get fairness report
 * - POST /compliance/fairness/check-threshold - Check threshold alerts
 */

import { logFairnessMetrics, checkThreshold, getFairnessReport } from "../../services/compliance/fairnessAuditService.js";

const fairnessAuditSchema = {
  body: {
    type: "object",
    required: ["jobId", "candidateCohort", "demographicGroup", "score", "assessmentType"],
    properties: {
      jobId: { type: "integer" },
      candidateCohort: { type: "string" },
      demographicGroup: { type: "string", enum: ["gender", "ethnicity", "age", "disability", "religion"] },
      score: { type: "number", minimum: 0, maximum: 100 },
      scoreBreakdown: { type: "object" },
      assessmentType: { type: "string" },
    },
  },
};

const fairnessMetricsQuerySchema = {
  querystring: {
    type: "object",
    properties: {
      jobId: { type: "integer" },
      startDate: { type: "string", format: "date-time" },
      endDate: { type: "string", format: "date-time" },
    },
  },
};

const fairnessThresholdSchema = {
  body: {
    type: "object",
    required: ["jobId"],
    properties: {
      jobId: { type: "integer" },
      threshold: { type: "number", minimum: 0, maximum: 1, default: 0.15 },
    },
  },
};

async function fairnessRoutes(fastify, options) {
  /**
   * POST /compliance/fairness/audit
   * Log fairness metrics for a candidate assessment
   */
  fastify.post("/audit", {
    schema: fairnessAuditSchema,
    preHandler: [fastify.authenticate, fastify.checkUser],
  }, async (request, reply) => {
    try {
      const { jobId, candidateCohort, demographicGroup, score, scoreBreakdown, assessmentType } = request.body;

      const result = await logFairnessMetrics({
        jobId,
        candidateCohort,
        demographicGroup,
        score,
        scoreBreakdown,
        assessmentType,
      });

      return reply.send({
        success: true,
        data: result.data,
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        success: false,
        error: "Failed to log fairness metrics",
        message: error.message,
      });
    }
  });

  /**
   * GET /compliance/fairness/metrics
   * Get fairness report for a job within a date range
   */
  fastify.get("/metrics", {
    schema: fairnessMetricsQuerySchema,
    preHandler: [fastify.authenticate, fastify.checkUser],
  }, async (request, reply) => {
    try {
      const { jobId, startDate, endDate } = request.query;

      if (!jobId) {
        return reply.status(400).send({
          success: false,
          error: "jobId is required",
        });
      }

      const result = await getFairnessReport({
        jobId: parseInt(jobId),
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
      });

      return reply.send(result);
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        success: false,
        error: "Failed to get fairness report",
        message: error.message,
      });
    }
  });

  /**
   * POST /compliance/fairness/check-threshold
   * Check if any demographic group falls below the threshold
   */
  fastify.post("/check-threshold", {
    schema: fairnessThresholdSchema,
    preHandler: [fastify.authenticate, fastify.checkUser],
  }, async (request, reply) => {
    try {
      const { jobId, threshold = 0.15 } = request.body;

      const result = await checkThreshold({
        jobId: parseInt(jobId),
        threshold,
      });

      return reply.send(result);
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        success: false,
        error: "Failed to check threshold",
        message: error.message,
      });
    }
  });
}

export default fairnessRoutes;
