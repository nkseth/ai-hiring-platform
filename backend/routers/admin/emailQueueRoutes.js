/**
 * Email Queue Management API Routes
 * Provides endpoints for monitoring and managing email queue via BullMQ
 */

import { 
  emailQueue, 
  getEmailQueueStats, 
  getFailedEmails, 
  retryFailedEmails,
  cleanCompletedEmails,
  cleanFailedEmails
} from '../../scripts/queue/emailQueue.js';
import { getLogger } from '../../services/logging/logger.js';
const logger = getLogger('router', 'admin');

async function emailQueueRoutes(fastify, options) {
  /**
   * GET /api/admin/emails/queue/stats
   * Get email queue statistics from BullMQ
   */
  fastify.get('/stats', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const stats = await getEmailQueueStats();

      return reply.send({
        success: true,
        data: {
          bullmq: stats,
          description: {
            waiting: 'Emails waiting to be processed',
            active: 'Emails currently being processed',
            completed: 'Successfully sent emails',
            failed: 'Failed emails (will be retried)',
            delayed: 'Scheduled emails waiting for their scheduled time'
          }
        }
      });
    } catch (error) {
      logger.error('[ADMIN] Error fetching email queue stats:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch queue stats'
      });
    }
  });

  /**
   * GET /api/admin/emails/queue/jobs
   * Get jobs from BullMQ queue
   */
  fastify.get('/jobs', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const { 
        status = 'waiting',
        limit = 50, 
        offset = 0
      } = request.query;

      const parsedOffset = Number.parseInt(offset, 10) || 0;
      const parsedLimit = Number.parseInt(limit, 10) || 50;
      const start = parsedOffset;
      const end = parsedLimit > 0 ? parsedOffset + parsedLimit - 1 : parsedOffset;

      let jobs;
      switch (status) {
        case 'waiting':
          jobs = await emailQueue.getWaiting(start, end);
          break;
        case 'active':
          jobs = await emailQueue.getActive(start, end);
          break;
        case 'completed':
          jobs = await emailQueue.getCompleted(start, end);
          break;
        case 'failed':
          jobs = await emailQueue.getFailed(start, end);
          break;
        case 'delayed':
          jobs = await emailQueue.getDelayed(start, end);
          break;
        default:
          jobs = [];
      }

      return reply.send({
        success: true,
        data: jobs.map(job => ({
          id: job.id,
          emailType: job.data?.emailType,
          recipientEmail: job.data?.recipientEmail,
          status: job.returnvalue ? 'completed' : job.failedReason ? 'failed' : 'pending',
          createdAt: job.timestamp,
          processedAt: job.processedOn,
          attempts: job.attemptsMade
        })),
        meta: {
          status,
          limit: parsedLimit,
          offset: parsedOffset
        }
      });
    } catch (error) {
      logger.error('[ADMIN] Error fetching jobs:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch jobs'
      });
    }
  });

  /**
   * POST /api/admin/emails/queue/process
   * Pause/Resume the queue
   */
  fastify.post('/process', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const { action } = request.body || {};
      
      if (action === 'pause') {
        await emailQueue.pause();
        return reply.send({
          success: true,
          message: 'Email queue paused'
        });
      } else if (action === 'resume') {
        await emailQueue.resume();
        return reply.send({
          success: true,
          message: 'Email queue resumed'
        });
      }

      return reply.send({
        success: true,
        message: 'Queue is running via BullMQ workers'
      });
    } catch (error) {
      logger.error('[ADMIN] Error controlling queue:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to control queue'
      });
    }
  });

  /**
   * POST /api/admin/emails/queue/retry
   * Retry failed emails
   */
  fastify.post('/retry', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const result = await retryFailedEmails();

      return reply.send({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error('[ADMIN] Error retrying failed emails:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to retry emails'
      });
    }
  });

  /**
   * DELETE /api/admin/emails/queue/clean
   * Clean completed/failed jobs from BullMQ
   */
  fastify.delete('/clean', {
    preValidation: [fastify.authenticate, fastify.checkAdmin],
  }, async (request, reply) => {
    try {
      const { type = 'completed', age = 3600 } = request.body || {};

      if (!['completed', 'failed'].includes(type)) {
        return reply.status(400).send({
          success: false,
          error: 'Invalid type. Use "completed" or "failed".'
        });
      }
      
      let result;
      if (type === 'completed') {
        result = await cleanCompletedEmails(age);
      } else if (type === 'failed') {
        result = await cleanFailedEmails(age);
      }

      return reply.send({
        success: true,
        message: `Cleaned ${type} jobs`,
        data: result
      });
    } catch (error) {
      logger.error('[ADMIN] Error cleaning queue:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to clean queue'
      });
    }
  });
}

export default emailQueueRoutes;
