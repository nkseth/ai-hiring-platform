/**
 * Email Queue using BullMQ
 * For reliable, production-grade email processing
 */

import { Queue } from 'bullmq';
import { getQueueConnection } from '../../lib/redis/connectionManager.js';

const queueOptions = {
  connection: getQueueConnection(),
  defaultJobOptions: {
    removeOnComplete: {
      age: 3600,
      count: 500
    },
    removeOnFail: {
      age: 604800, // 7 days
      count: 100
    },
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    timeout: 60000
  },
  settings: {
    stalledInterval: 30000,
    maxStalledCount: 2
  },
  prefix: 'bull'
};

// Create the queue instance
const emailQueue = new Queue('email-processing', {
  ...queueOptions,
  defaultJobOptions: {
    ...queueOptions.defaultJobOptions,
    priority: 5,
  }
});

export { emailQueue };

export function getEmailQueueStats() {
  return Promise.all([
    emailQueue.getWaitingCount(),
    emailQueue.getActiveCount(),
    emailQueue.getCompletedCount(),
    emailQueue.getFailedCount(),
    emailQueue.getDelayedCount()
  ]).then(([waiting, active, completed, failed, delayed]) => ({
    waiting,
    active,
    completed,
    failed,
    delayed,
    total: waiting + active + delayed
  }));
}

export async function getFailedEmails(limit = 50) {
  return emailQueue.getFailed(0, limit);
}

export async function retryFailedEmails() {
  const failedJobs = await emailQueue.getFailed();
  
  for (const job of failedJobs) {
    await job.retry();
  }
  
  return {
    success: true,
    retried: failedJobs.length
  };
}

export async function cleanCompletedEmails(age = 3600) {
  return emailQueue.clean(age, 100, 'completed');
}

export async function cleanFailedEmails(age = 604800) {
  return emailQueue.clean(age, 100, 'failed');
}

/**
 * Add email to queue
 */
export async function addEmailToQueue({
  emailType,
  recipientEmail,
  recipientName,
  subject,
  htmlContent,
  textContent,
  templateData,
  organizationId,
  userId,
  priority = 5,
  scheduledFor = null
}) {
  const jobData = {
    emailType,
    recipientEmail,
    recipientName,
    subject,
    htmlContent,
    textContent,
    templateData,
    organizationId,
    userId,
    createdAt: new Date().toISOString()
  };

  const jobOptions = {
    priority,
    jobId: `${emailType}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  };

  if (scheduledFor) {
    const delay = new Date(scheduledFor).getTime() - Date.now();
    if (delay > 0) {
      jobOptions.delay = delay;
    }
  }

  const job = await emailQueue.add(emailType, jobData, jobOptions);
  
  return {
    success: true,
    jobId: job.id,
    queueId: job.id
  };
}

/**
 * Add bulk emails to queue
 */
export async function addBulkEmailsToQueue(emails) {
  const jobs = emails.map(email => ({
    name: email.emailType,
    data: {
      ...email,
      createdAt: new Date().toISOString()
    },
    opts: {
      priority: email.priority || 5
    }
  }));

  const results = await emailQueue.addBulk(jobs);
  return {
    success: true,
    count: results.length,
    jobs: results
  };
}

export default {
  emailQueue,
  addEmailToQueue,
  addBulkEmailsToQueue,
  getEmailQueueStats,
  getFailedEmails,
  retryFailedEmails,
  cleanCompletedEmails,
  cleanFailedEmails
};
