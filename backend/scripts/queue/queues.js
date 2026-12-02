import { Queue } from 'bullmq';
import { getQueueConnection } from '../../lib/redis/connectionManager.js';

/**
 * Get shared queue options using the connection manager
 * All queues will use the connection pool from connectionManager
 */
const getQueueOptions = () => ({
  connection: getQueueConnection(),
  defaultJobOptions: {
    removeOnComplete: {
      age: 3600,
      count: 100
    },
    removeOnFail: {
      age: 86400,
      count: 50
    },
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    }
  },
  settings: {
    stalledInterval: 30 * 1000,
    maxStalledCount: 2
  },
  prefix: 'bull'
});

// Create queues with connection pool
const queueOptions = getQueueOptions();
export const resumeQueue = new Queue('resume-processing', queueOptions);
export const screeningQueue = new Queue('candidate-screening', queueOptions);
export const assessmentCompletionQueue = new Queue('assessment-completion', queueOptions);
export const callInitiationQueue = new Queue('call-initiation', queueOptions);
export const interviewTranscriptQueue = new Queue('interview-transcript-processing', queueOptions);

// Analytics daily rollup: recomputes analytics_daily_stage_stats on a fixed
// interval — see services/analytics/dailyRollupService.js.
export const analyticsRollupQueue = new Queue('analytics-rollup', queueOptions);

// Bulk actions queue with custom settings for longer running jobs
export const bulkActionsQueue = new Queue('bulk-actions', {
  ...queueOptions,
  defaultJobOptions: {
    ...queueOptions.defaultJobOptions,
    removeOnComplete: { age: 86400, count: 200 },   // 24h (keep longer)
    removeOnFail: { age: 604800, count: 100 },      // 7 days
    backoff: { type: 'exponential', delay: 5000 },
  },
  settings: {
    stalledInterval: 60000,    // 60s (bulk jobs take longer)
    maxStalledCount: 2,
  },
});

// Add error handlers for all queues
[resumeQueue, screeningQueue, assessmentCompletionQueue, callInitiationQueue, interviewTranscriptQueue, bulkActionsQueue, analyticsRollupQueue].forEach((queue) => {
  queue.on('error', (error) => {
    console.error(`[QUEUE ${queue.name}] Error:`, error.message);
  });
});

export { getQueueOptions };