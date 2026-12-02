/**
 * Admin Queue Health Routes
 * Exposes pipeline queue metrics for the system health dashboard.
 */

import {
  resumeQueue,
  screeningQueue,
  assessmentCompletionQueue,
  callInitiationQueue,
  interviewTranscriptQueue,
  bulkActionsQueue,
} from '../../scripts/queue/queues.js';
import {
  successWithData,
  badRequestError,
  notFoundError,
  internalServerError,
} from '../../services/utils/responseHandler.js';

const PIPELINE_QUEUES = [
  resumeQueue,
  screeningQueue,
  assessmentCompletionQueue,
  callInitiationQueue,
  interviewTranscriptQueue,
  bulkActionsQueue,
];

const QUEUE_BY_NAME = Object.fromEntries(
  PIPELINE_QUEUES.map((queue) => [queue.name, queue])
);

const ALERT_THRESHOLDS = {
  waitingJobs: 100,
  failedJobs: 10,
};

function getQueueByName(name) {
  return QUEUE_BY_NAME[name] || null;
}

async function getQueueSnapshot(queue) {
  const [waiting, active, completed, failed, isPaused] = await Promise.all([
    queue.getWaitingCount(),
    queue.getActiveCount(),
    queue.getCompletedCount(),
    queue.getFailedCount(),
    queue.isPaused(),
  ]);

  return {
    waiting,
    active,
    completed,
    failed,
    isPaused,
  };
}

function mapOverallStatus(queues, alerts) {
  if (alerts.some((a) => a.severity === 'critical')) {
    return 'degraded';
  }
  if (alerts.length > 0) {
    return 'degraded';
  }

  const hasFailures = Object.values(queues).some((q) => q.failed > ALERT_THRESHOLDS.failedJobs);
  if (hasFailures) {
    return 'degraded';
  }

  return 'healthy';
}

function buildAlerts(queues) {
  const alerts = [];

  for (const [name, stats] of Object.entries(queues)) {
    if (stats.waiting > ALERT_THRESHOLDS.waitingJobs) {
      alerts.push({
        type: 'HIGH_QUEUE_BACKLOG',
        severity: 'warning',
        queue: name,
        message: `${stats.waiting} jobs waiting (threshold: ${ALERT_THRESHOLDS.waitingJobs})`,
      });
    }

    if (stats.failed > ALERT_THRESHOLDS.failedJobs) {
      alerts.push({
        type: 'HIGH_FAILURE_RATE',
        severity: 'critical',
        queue: name,
        message: `${stats.failed} failed jobs (threshold: ${ALERT_THRESHOLDS.failedJobs})`,
      });
    }

    if (stats.isPaused && stats.waiting > 0) {
      alerts.push({
        type: 'QUEUE_PAUSED',
        severity: 'warning',
        queue: name,
        message: `Queue is paused with ${stats.waiting} waiting jobs`,
      });
    }
  }

  return alerts;
}

async function queueRoutes(fastify) {
  /**
   * GET /api/admin/queues/health
   */
  fastify.get('/health', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const snapshots = await Promise.all(
        PIPELINE_QUEUES.map(async (queue) => ({
          name: queue.name,
          stats: await getQueueSnapshot(queue),
        }))
      );

      const queues = Object.fromEntries(
        snapshots.map(({ name, stats }) => [name, stats])
      );

      const alerts = buildAlerts(queues);
      const status = mapOverallStatus(queues, alerts);

      return successWithData(reply, {
        status,
        queues,
        alerts,
        lastCheck: new Date().toISOString(),
      });
    } catch (error) {
      fastify.log.error(error, 'Failed to fetch queue health');
      return internalServerError(reply, 'Failed to fetch queue health');
    }
  });

  /**
   * GET /api/admin/queues/metrics
   */
  fastify.get('/metrics', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const snapshots = await Promise.all(
        PIPELINE_QUEUES.map(async (queue) => ({
          name: queue.name,
          stats: await getQueueSnapshot(queue),
        }))
      );

      const metrics = Object.fromEntries(
        snapshots.map(({ name, stats }) => [
          name,
          {
            ...stats,
            total: stats.waiting + stats.active + stats.completed + stats.failed,
            successRate:
              stats.completed + stats.failed > 0
                ? ((stats.completed / (stats.completed + stats.failed)) * 100).toFixed(1)
                : '100.0',
          },
        ])
      );

      return successWithData(reply, metrics);
    } catch (error) {
      fastify.log.error(error, 'Failed to fetch queue metrics');
      return internalServerError(reply, 'Failed to fetch queue metrics');
    }
  });

  /**
   * GET /api/admin/queues/:queueName
   */
  fastify.get('/:queueName', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const { queueName } = request.params;
      const {
        page = 1,
        pageSize = 20,
        status,
      } = request.query;

      const queue = getQueueByName(queueName);
      if (!queue) {
        return notFoundError(reply, `Unknown queue: ${queueName}`);
      }

      const stats = await getQueueSnapshot(queue);
      const response = {
        name: queueName,
        ...stats,
        total: stats.waiting + stats.active + stats.completed + stats.failed,
        successRate:
          stats.completed + stats.failed > 0
            ? ((stats.completed / (stats.completed + stats.failed)) * 100).toFixed(1)
            : '100.0',
      };

      if (status === 'failed') {
        const start = (Number(page) - 1) * Number(pageSize);
        const end = start + Number(pageSize) - 1;
        const failedJobs = await queue.getFailed(start, end);

        response.jobs = failedJobs.map((job) => ({
          id: job.id,
          name: job.name,
          failedReason: job.failedReason,
          attemptsMade: job.attemptsMade,
          timestamp: job.timestamp,
          processedOn: job.processedOn,
          finishedOn: job.finishedOn,
          data: job.data,
        }));
        response.pagination = {
          page: Number(page),
          pageSize: Number(pageSize),
          total: stats.failed,
        };
      }

      return successWithData(reply, response);
    } catch (error) {
      fastify.log.error(error, 'Failed to fetch queue info');
      return internalServerError(reply, 'Failed to fetch queue info');
    }
  });

  /**
   * POST /api/admin/queues/:queueName/retry-failed
   */
  fastify.post('/:queueName/retry-failed', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const { queueName } = request.params;
      const queue = getQueueByName(queueName);
      if (!queue) {
        return notFoundError(reply, `Unknown queue: ${queueName}`);
      }

      const failedJobs = await queue.getFailed(0, 99);
      let retried = 0;

      for (const job of failedJobs) {
        await job.retry();
        retried += 1;
      }

      return successWithData(reply, {
        queueName,
        retried,
      }, `Retried ${retried} failed job(s) in ${queueName}`);
    } catch (error) {
      fastify.log.error(error, 'Failed to retry failed jobs');
      return internalServerError(reply, 'Failed to retry failed jobs');
    }
  });

  /**
   * POST /api/admin/queues/:queueName/cleanup
   */
  fastify.post('/:queueName/cleanup', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const { queueName } = request.params;
      const keepLast = Number(request.body?.keepLast ?? 50);

      if (Number.isNaN(keepLast) || keepLast < 0) {
        return badRequestError(reply, 'keepLast must be a non-negative number');
      }

      const queue = getQueueByName(queueName);
      if (!queue) {
        return notFoundError(reply, `Unknown queue: ${queueName}`);
      }

      // Remove completed jobs older than 1 hour, keep at most `keepLast`
      const cleanedCompleted = await queue.clean(3600 * 1000, keepLast, 'completed');
      const cleanedFailed = await queue.clean(24 * 3600 * 1000, Math.min(keepLast, 20), 'failed');

      return successWithData(reply, {
        queueName,
        cleanedCompleted: cleanedCompleted.length,
        cleanedFailed: cleanedFailed.length,
      }, `Cleaned ${cleanedCompleted.length} completed and ${cleanedFailed.length} failed jobs`);
    } catch (error) {
      fastify.log.error(error, 'Failed to cleanup queue');
      return internalServerError(reply, 'Failed to cleanup queue');
    }
  });
}

export default queueRoutes;
