/**
 * Email Queue Worker using BullMQ
 * Processes queued emails via BullMQ for production-grade reliability
 * 
 * Run with: node scripts/emailWorker.js
 * Or with PM2: pm2 start scripts/emailWorker.js --name email-worker
 */

import { Worker, UnrecoverableError } from 'bullmq';
import { getWorkerConnection } from '../lib/redis/connectionManager.js';

const EMAIL_WORKER_CONCURRENCY = parseInt(process.env.EMAIL_WORKER_CONCURRENCY) || 5;

/**
 * Process a single email job
 */
async function processEmailJob(job) {
  const { 
    emailType,
    recipientEmail,
    recipientName,
    subject,
    htmlContent,
    textContent,
    templateData,
    organizationId,
    userId
  } = job.data;

  const maskedEmail = recipientEmail
    ? recipientEmail.replace(/(^.).*(@.*$)/, '$1***$2')
    : 'unknown';
  console.log(`[EMAIL WORKER] Processing ${emailType} email for ${maskedEmail} (Job ID: ${job.id})`);
  
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;

  if (!apiKey || !senderEmail) {
    throw new UnrecoverableError('BREVO_API_KEY and BREVO_SENDER_EMAIL are required (email not configured)');
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: senderEmail, name: process.env.BREVO_SENDER_NAME || 'hireflow.example.com' },
        to: [{ email: recipientEmail, name: recipientName || undefined }],
        subject: subject || 'Notification from hireflow.example.com',
        htmlContent: htmlContent || textContent || ' ',
        textContent: textContent || undefined
      })
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(`Brevo ${res.status}: ${result.message || res.statusText}`);
      err.status = res.status;
      throw err;
    }

    console.log(`[EMAIL WORKER] Sent ${emailType} to ${maskedEmail}`);
    
    return {
      success: true,
      messageId: result.messageId
    };

  } catch (error) {
    console.error(`[EMAIL WORKER] Failed to send ${emailType} to ${maskedEmail}:`, error.message);

    // Throw unrecoverable error for certain failures
    if (error.status === 401 || error.status === 400 || error.message.includes('not configured')) {
      throw new UnrecoverableError(error.message);
    }

    throw error;
  }
}

/**
 * Create and start the email worker
 */
function createEmailWorker() {
  const worker = new Worker('email-processing', processEmailJob, {
    connection: getWorkerConnection(),
    concurrency: EMAIL_WORKER_CONCURRENCY,
    prefix: 'bull',
    removeOnComplete: {
      age: 3600,
      count: 500
    },
    removeOnFail: {
      age: 604800,
      count: 100
    },
    settings: {
      stalledInterval: 30000,
      maxStalledCount: 2
    }
  });

  worker.on('completed', (job) => {
    console.log(`[EMAIL WORKER] ✅ Job ${job.id} completed`);
  });

  worker.on('failed', (job, error) => {
    const jobId = job?.id ?? 'unknown';
    console.error(`[EMAIL WORKER] ❌ Job ${jobId} failed:`, error.message);
  });

  worker.on('error', (error) => {
    console.error('[EMAIL WORKER] Worker error:', error.message);
  });

  worker.on('stalled', (jobId) => {
    console.warn(`[EMAIL WORKER] Job ${jobId} stalled`);
  });

  return worker;
}

let emailWorker = null;

function startEmailWorker(options = {}) {
  const { registerShutdownHandlers = true } = options;

  if (emailWorker) {
    console.log('[EMAIL WORKER] Already running');
    return emailWorker;
  }

  console.log('===========================================');
  console.log('Email Queue Worker (BullMQ) Starting...');
  console.log(`Concurrency: ${EMAIL_WORKER_CONCURRENCY}`);
  console.log('===========================================');

  emailWorker = createEmailWorker();

  if (registerShutdownHandlers) {
    // Graceful shutdown
    const handleShutdown = async (signal) => {
      console.log(`[EMAIL WORKER] ${signal} received, shutting down...`);
      try {
        if (emailWorker) {
          await emailWorker.close();
        }
      } catch (shutdownError) {
        console.error('[EMAIL WORKER] Shutdown error:', shutdownError);
      } finally {
        process.exit(0);
      }
    };

    process.on('SIGTERM', () => handleShutdown('SIGTERM'));
    process.on('SIGINT', () => handleShutdown('SIGINT'));
  }

  return emailWorker;
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  startEmailWorker();
}

export { startEmailWorker, createEmailWorker };
