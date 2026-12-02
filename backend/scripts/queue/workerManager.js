import { UnrecoverableError, Worker } from 'bullmq';
import { cpus } from 'os';
import { getWorkerConnection } from '../../lib/redis/connectionManager.js';
import { isUnrecoverableError, getUnrecoverableErrorMessage } from '../../services/utils/errorHandler.js';

import { ResumeAnalysisQueue } from '../../services/sourcing/SourcingJob.js';
import { ScreeningAnalysisQueue } from '../../services/screening/ScreeningJob.js';
import { AssessmentAnalysisQueue } from '../../services/assessment/AssessmentProcessingJob.js';
import { InterviewTranscriptProcessingQueue } from '../../services/interview/InterviewProcessingJob.js';
import { publishJobUpdateToRedis } from '../../services/database/jobUpdateService.js';
import { processBulkAction } from '../../services/bulkActions/bulkActionWorker.js';
import { runRollup } from '../../services/analytics/dailyRollupService.js';

import {
  resumeQueue,
  screeningQueue,
  assessmentCompletionQueue,
  callInitiationQueue,
  interviewTranscriptQueue,
  bulkActionsQueue,
  analyticsRollupQueue
} from './queues.js';

/**
 * Initialize worker
 * @param {PrismaClient} prisma - Prisma client
 * @param {object} options - Worker options
 * @param {string[]} options.queues - Queues to start (default: all)
 */
export function initializeWorker(prisma, options = {}) {
  const selectedQueues = Array.isArray(options.queues) && options.queues.length > 0
    ? options.queues
    : ['resume', 'screening', 'assessment', 'call-initiation', 'interview-transcript', 'bulk-actions', 'analytics-rollup'];
  const shouldStart = (queueKey) => selectedQueues.includes(queueKey);

  const cpuCores = cpus().length;
  const concurrency = parseInt(process.env.WORKER_CONCURRENCY, 10) || Math.max(1, Math.floor(cpuCores * 0.6));

  console.log(`[WORKER] Initializing with concurrency ${concurrency} (${cpuCores} cores available)`);
  
  const workerOptions = {
    connection: getWorkerConnection(),
    prefix: 'bull',
    concurrency,
    drainDelay: 5,
    settings: {
      stalledInterval: 30000,
      lockDuration: 120000,
      maxStalledCount: 2
    }
  };

  const worker = shouldStart('resume') ? new Worker('resume-processing',
    async (job) => {
      const now = Date.now();
      const createdAt = job.timestamp || (job.data && job.data.timestamp ? new Date(job.data.timestamp).getTime() : null);
      if (createdAt) {
        const delayMs = now - createdAt;
        console.log(`[TIMING] Job ${job.id} added at ${new Date(createdAt).toISOString()}, picked up at ${new Date(now).toISOString()}, delay: ${delayMs}ms`);
      } else {
        console.log(`[TIMING] Job ${job.id} pickup time: ${new Date(now).toISOString()} (no creation timestamp found)`);
      }
      try {
        if (process.env.NODE_ENV === 'development') {
          const state = await job.getState();
          console.log(`[DEBUG] Job ${job.id} state on receipt: ${state}`);
          const waiting = await resumeQueue.getWaiting();
          const active = await resumeQueue.getActive();
          const completed = await resumeQueue.getCompleted();
          const failed = await resumeQueue.getFailed();
          console.log(`[DEBUG] Queue stats: waiting=${waiting.length}, active=${active.length}, completed=${completed.length}, failed=${failed.length}`);
        }
        
        return await ResumeAnalysisQueue(job, prisma);
      } catch (error) {
        console.error(`Worker caught error for job ${job.id}:`, error);

        if (isUnrecoverableError(error)) {
          console.log(`[WORKER] UnrecoverableError detected for job ${job.id} (wrapped: ${!!error.originalError}): ${error.message}`);
          throw new UnrecoverableError(getUnrecoverableErrorMessage(error));
        }

        throw error;
      }
    }, 
    workerOptions
  ) : null;

  const screeningWorker = shouldStart('screening') ? new Worker('candidate-screening',
    async (job) => {
      const now = Date.now();
      const createdAt = job.timestamp || (job.data && job.data.timestamp ? new Date(job.data.timestamp).getTime() : null);
      if (createdAt) {
        const delayMs = now - createdAt;
        console.log(`[SCREENING TIMING] Job ${job.id} added at ${new Date(createdAt).toISOString()}, picked up at ${new Date(now).toISOString()}, delay: ${delayMs}ms`);
      } else {
        console.log(`[SCREENING TIMING] Job ${job.id} pickup time: ${new Date(now).toISOString()} (no creation timestamp found)`);
      }
      try {
        if (process.env.NODE_ENV === 'development') {
          console.log(`[SCREENING DEBUG] Processing job ${job.id} with data:`, job.data);
        }
        return await ScreeningAnalysisQueue(job, prisma);
      } catch (error) {
        console.error(`Screening worker caught error for job ${job.id}:`, error);

        if (isUnrecoverableError(error)) {
          console.log(`[SCREENING WORKER] UnrecoverableError for job ${job.id}: ${getUnrecoverableErrorMessage(error)}`);
          throw new UnrecoverableError(getUnrecoverableErrorMessage(error));
        }

        throw error;
      }
    }, 
    workerOptions
  ) : null;

  if (screeningWorker) screeningWorker.on('error', (error) => {
    console.error('[SCREENING WORKER] Error:', error);
  });

  if (screeningWorker) screeningWorker.on('failed', async (job, error) => {
    console.error(`Screening job ${job?.id} failed with error:`, error);
    
    // 'failed' fires on every attempt; only notify once BullMQ has given up.
    const willRetry = job && job.attemptsMade < (job.opts?.attempts || 1) && !isUnrecoverableError(error);
    if (job && job.data && !willRetry) {
      const { jobId, candidateId } = job.data;
      
      try {
        await publishJobUpdateToRedis(jobId, {
          progressPercent: 0,
          eventType: "SCREENING",
          status: "FAILED",
          message: `Screening process failed after ${job.opts.attempts} attempts`,
          error: error.message,
          attemptNumber: job.attemptsMade,
          maxAttempts: job.opts.attempts,
          candidateId,
          finalFailure: true
        });
        
        console.log(`Sent final screening failure SSE notification for job ${job.id}`);
      } catch (notificationError) {
        console.error(`Failed to send final screening failure SSE notification for job ${job.id}:`, notificationError);
      }
    }
  });

  if (screeningWorker) screeningWorker.on('completed', (job) => {
    console.log(`Screening job ${job.id} completed successfully`);
  });

  if (screeningWorker) screeningWorker.on('stalled', (jobId) => {
    console.warn(`Screening job ${jobId} has stalled`);
  });

  const assessmentCompletionWorker = shouldStart('assessment') ? new Worker('assessment-completion',
    async (job) => {
      const now = Date.now();
      const createdAt = job.timestamp || (job.data && job.data.timestamp ? new Date(job.data.timestamp).getTime() : null);
      if (createdAt) {
        const delayMs = now - createdAt;
        console.log(`[ASSESSMENT TIMING] Job ${job.id} added at ${new Date(createdAt).toISOString()}, picked up at ${new Date(now).toISOString()}, delay: ${delayMs}ms`);
      } else {
        console.log(`[ASSESSMENT TIMING] Job ${job.id} pickup time: ${new Date(now).toISOString()} (no creation timestamp found)`);
      }
      try {
        if (process.env.NODE_ENV === 'development') {
          console.log(`[ASSESSMENT DEBUG] Processing job ${job.id} with data:`, job.data);
        }
        return await AssessmentAnalysisQueue(job, prisma);
      } catch (error) {
        console.error(`Assessment completion worker caught error for job ${job.id}:`, error);

        if (isUnrecoverableError(error)) {
          console.log(`[ASSESSMENT WORKER] UnrecoverableError for job ${job.id}: ${getUnrecoverableErrorMessage(error)}`);
          throw new UnrecoverableError(getUnrecoverableErrorMessage(error));
        }

        throw error;
      }
    }, 
    workerOptions
  ) : null;

  if (assessmentCompletionWorker) assessmentCompletionWorker.on('error', (error) => {
    console.error('[ASSESSMENT WORKER] Error:', error);
  });

  if (assessmentCompletionWorker) assessmentCompletionWorker.on('failed', async (job, error) => {
    console.error(`Assessment completion job ${job?.id} failed with error:`, error);
    
    if (job && job.data) {
      const { jobId, candidateId, attemptId } = job.data;
      
      try {
        await publishJobUpdateToRedis(jobId, {
          progressPercent: 0,
          eventType: "ASSESSMENT",
          status: "FAILED",
          message: `Assessment completion processing failed after ${job.opts.attempts} attempts`,
          error: error.message,
          attemptNumber: job.attemptsMade,
          maxAttempts: job.opts.attempts,
          candidateId,
          attemptId,
          finalFailure: true
        });
        
        console.log(`Sent final assessment failure SSE notification for job ${job.id}`);
      } catch (notificationError) {
        console.error(`Failed to send final assessment failure SSE notification for job ${job.id}:`, notificationError);
      }
    }
  });

  if (assessmentCompletionWorker) assessmentCompletionWorker.on('completed', (job) => {
    console.log(`Assessment completion job ${job.id} completed successfully`);
  });

  if (assessmentCompletionWorker) assessmentCompletionWorker.on('stalled', (jobId) => {
    console.warn(`Assessment completion job ${jobId} has stalled`);
  });

  if (worker) worker.on('error', (error) => {
    console.error('Worker error:', error);
  });

  if (worker) worker.on('failed', async (job, error) => {
    console.error(`Job ${job?.id} failed with error:`, error);
    
    if (job && job.data) {
      const { jobId, candidateId, queueId } = job.data;
      
      try {
        const { 
          publishJobUpdateToRedis, 
          categorizeError, 
          getUserFriendlyErrorMessage,
          checkAndHandleAllAttemptsFailed
        } = await import('../../services/utils/common.js');
        
        const category = categorizeError(error);
        const userMessage = getUserFriendlyErrorMessage(error, category);
        
        const isDuplicate = category === 'DUPLICATE_CANDIDATE_UNRECOVERABLE_ERROR' || 
                           error.message?.includes('Duplicate candidate') ||
                           error.message?.includes('already exists for');
        
        const finalStatus = isDuplicate ? 'DUPLICATE' : 'FAILED';
        
        await publishJobUpdateToRedis(jobId, {
          progressPercent: 0,
          eventType: "SOURCING",
          status: finalStatus,
          message: isDuplicate 
            ? `Duplicate candidate detected: ${userMessage}`
            : `Resume processing failed after ${job.opts.attempts} attempts: ${userMessage}`,
          error: userMessage,
          errorCategory: category,
          technicalError: error.message,
          attemptNumber: job.attemptsMade,
          maxAttempts: job.opts.attempts,
          candidateId,
          finalFailure: !isDuplicate,
          isDuplicate
        });
        
        if (queueId) {
          try {
            await prisma.analysisQueue.update({
              where: { id: Number(queueId) },
              data: {
                status: finalStatus,
                error: isDuplicate 
                  ? `Duplicate candidate: ${error.message}`
                  : `Final failure after ${job.opts.attempts} attempts: ${error.message}`,
                completedAt: new Date()
              }
            });
          } catch (updateError) {
            console.error(`Failed to update analysis queue status: ${updateError.message}`);
          }
        }
        
        if (candidateId && !isDuplicate) {
          try {
            await prisma.jobUser.update({
              where: { id: Number(candidateId) },
              data: { stageStatus: "FAILED" }
            });
          } catch (updateError) {
            console.error(`Failed to update candidate status: ${updateError.message}`);
          }
        }
        
        if (candidateId && jobId && !isDuplicate) {
          try {
            const attemptId = Number(job?.data?.attemptId || job?.data?.levelAttemptId);
            if (Number.isFinite(attemptId)) {
              const attemptRecord = {
                id: attemptId,
                candidateId,
                jobDefinitionId: jobId,
                status: 'PERMANENTLY_FAILED',
                type: 'SOURCING'
              };
              await checkAndHandleAllAttemptsFailed(
                attemptRecord,
                candidateId,
                jobId,
                'SOURCING',
                error?.message || 'Final attempt failed',
                prisma
              );
              console.log(`✅ Stage and level status updated for final failure - candidate ${candidateId}`);
            } else {
              console.warn('Skipping attempt handling: no numeric attemptId/levelAttemptId present on job data.');
            }
          } catch (updateError) {
            console.error(`Failed to update stage/level status: ${updateError.message}`);
          }
        }
        
        console.log(`Sent final failure SSE notification for job ${job.id}`);
      } catch (notificationError) {
        console.error(`Failed to send final failure SSE notification for job ${job.id}:`, notificationError);
      }
    }
  });

  if (worker) worker.on('completed', (job) => {
    console.log(`Job ${job.id} completed successfully`);
  });

  if (worker) worker.on('stalled', (jobId) => {
    console.warn(`Job ${jobId} has stalled`);
  });

  const callInitiationWorker = shouldStart('call-initiation') ? new Worker('call-initiation', async (job) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[CALL INITIATION WORKER] Processing delayed call job ${job.id}:`, job.data);
    }
    
    if (job.name === 'sweep-stale-calls') {
      const { failStaleCallAttempts } = await import('../../services/scheduling/staleCallSweeper.js');
      return await failStaleCallAttempts(prisma);
    }

    const { attemptId, candidateId } = job.data;
    
    if (!attemptId) {
      throw new Error(`Missing attemptId in job data: ${JSON.stringify(job.data)}`);
    }
    
    try {
      // Check if the attempt was cancelled during the delay window (e.g. user cancelled within 30s)
      const attempt = await prisma.levelAttempt.findUnique({
        where: { id: Number(attemptId) },
        select: { status: true }
      });

      if (!attempt) {
        console.log(`[CALL INITIATION WORKER] Attempt ${attemptId} not found, skipping call`);
        return { skipped: true, reason: 'Attempt not found' };
      }

      if (attempt.status === 'CANCELED' || attempt.status === 'CANCELLED') {
        console.log(`[CALL INITIATION WORKER] Attempt ${attemptId} was cancelled during delay window, skipping call`);
        return { skipped: true, reason: 'Attempt was cancelled before call initiation' };
      }

      if (attempt.status !== 'SCHEDULED') {
        console.log(`[CALL INITIATION WORKER] Attempt ${attemptId} is in '${attempt.status}' status (expected SCHEDULED), skipping call`);
        return { skipped: true, reason: `Unexpected status: ${attempt.status}` };
      }

      const { initializeCallForAttempt } = await import('../../services/scheduling/callInitiationService.js');
      
      const isFinalAttempt = job.attemptsMade + 1 >= (job.opts?.attempts || 1);
      const result = await initializeCallForAttempt(attemptId, prisma, { isFinalAttempt });
      
      console.log(`[CALL INITIATION WORKER] Successfully initialized call for attemptId ${attemptId}:`, result);
      
      return result;
    } catch (error) {
      console.error(`[CALL INITIATION WORKER] Failed to initialize call for attemptId ${attemptId}:`, error);
      throw error;
    }
  }, {
    connection: getWorkerConnection(),
    prefix: 'bull',
    concurrency: Math.max(1, Math.floor(concurrency / 2)),
    drainDelay: 5
  }) : null;

  // Fails screening calls that never got a result webhook (see staleCallSweeper.js).
  if (callInitiationWorker) {
    callInitiationQueue.add('sweep-stale-calls', {}, { repeat: { every: 10 * 60 * 1000 }, removeOnComplete: true, removeOnFail: true })
      .catch((error) => console.error('[CALL INITIATION WORKER] Failed to schedule stale-call sweep:', error));
  }

  if (callInitiationWorker) callInitiationWorker.on('error', (error) => {
    console.error('[CALL INITIATION WORKER] Error:', error);
  });

  if (callInitiationWorker) callInitiationWorker.on('failed', (job, err) => {
    console.error(`[CALL INITIATION WORKER] Job ${job?.id} failed:`, err);
  });

  if (callInitiationWorker) callInitiationWorker.on('completed', (job) => {
    console.log(`[CALL INITIATION WORKER] Job ${job.id} completed successfully`);
  });

  if (callInitiationWorker) callInitiationWorker.on('stalled', (jobId) => {
    console.warn(`[CALL INITIATION WORKER] Job ${jobId} has stalled`);
  });

  const interviewTranscriptWorker = shouldStart('interview-transcript') ? new Worker('interview-transcript-processing', async (job) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[INTERVIEW TRANSCRIPT WORKER] Processing transcript job ${job.id}:`, job.data);
    }
    
    const { levelAttemptId, candidateId, jobId } = job.data;
    
    try {
      const result = await InterviewTranscriptProcessingQueue(job, prisma);
      
      console.log(`[INTERVIEW TRANSCRIPT WORKER] Successfully processed transcript for levelAttemptId ${levelAttemptId}:`, result);
      
      return result;
    } catch (error) {
      console.error(`[INTERVIEW TRANSCRIPT WORKER] Failed to process transcript for levelAttemptId ${levelAttemptId}:`, error);

      if (isUnrecoverableError(error)) {
        console.log(`[INTERVIEW TRANSCRIPT WORKER] UnrecoverableError for job ${job.id}: ${getUnrecoverableErrorMessage(error)}`);
        throw new UnrecoverableError(getUnrecoverableErrorMessage(error));
      }

      throw error;
    }
  }, {
    connection: getWorkerConnection(),
    prefix: 'bull',
    concurrency: Math.max(1, Math.floor(concurrency / 2)),
    drainDelay: 5
  }) : null;

  if (interviewTranscriptWorker) interviewTranscriptWorker.on('error', (error) => {
    console.error('[INTERVIEW TRANSCRIPT WORKER] Error:', error);
  });

  if (interviewTranscriptWorker) interviewTranscriptWorker.on('failed', (job, err) => {
    console.error(`[INTERVIEW TRANSCRIPT WORKER] Job ${job?.id} failed:`, err);
  });

  if (interviewTranscriptWorker) interviewTranscriptWorker.on('completed', (job) => {
    console.log(`[INTERVIEW TRANSCRIPT WORKER] Job ${job.id} completed successfully`);
  });

  if (interviewTranscriptWorker) interviewTranscriptWorker.on('stalled', (jobId) => {
    console.warn(`[INTERVIEW TRANSCRIPT WORKER] Job ${jobId} has stalled`);
  });

  // --- BULK ACTIONS WORKER ---
  const bulkActionsWorker = shouldStart('bulk-actions') ? new Worker('bulk-actions', async (job) => {
    console.log(`[BULK ACTIONS WORKER] Processing job ${job.id} for bulkActionId: ${job.data?.bulkActionId}`);
    try {
      return await processBulkAction(job, prisma);
    } catch (error) {
      console.error(`[BULK ACTIONS WORKER] Job ${job.id} failed:`, error);
      throw error;
    }
  }, {
    connection: getWorkerConnection(),
    prefix: 'bull',
    concurrency: Math.max(1, Math.floor(concurrency / 3)),
    drainDelay: 5,
    settings: {
      stalledInterval: 60000,
      lockDuration: 300000,
      maxStalledCount: 2
    }
  }) : null;

  if (bulkActionsWorker) bulkActionsWorker.on('error', (error) => { console.error('[BULK ACTIONS WORKER] Error:', error); });
  if (bulkActionsWorker) bulkActionsWorker.on('failed', (job, err) => { console.error(`[BULK ACTIONS WORKER] Job ${job?.id} failed:`, err); });
  if (bulkActionsWorker) bulkActionsWorker.on('completed', (job) => { console.log(`[BULK ACTIONS WORKER] Job ${job.id} completed successfully`); });
  if (bulkActionsWorker) bulkActionsWorker.on('stalled', (jobId) => { console.warn(`[BULK ACTIONS WORKER] Job ${jobId} has stalled`); });

  // --- ANALYTICS ROLLUP WORKER ---
  // Recomputes analytics_daily_stage_stats every 15 minutes so /dashboard/overview/daily-metrics
  // reads a small precomputed table instead of scanning level_attempts. Scheduled as a
  // BullMQ repeatable job.
  const analyticsRollupWorker = shouldStart('analytics-rollup') ? new Worker('analytics-rollup', async (job) => {
    return await runRollup(prisma, { lookbackDays: 3 });
  }, {
    connection: getWorkerConnection(),
    prefix: 'bull',
    concurrency: 1,
    drainDelay: 5
  }) : null;

  if (analyticsRollupWorker) {
    analyticsRollupQueue.add('rollup', {}, { repeat: { every: 15 * 60 * 1000 }, removeOnComplete: true, removeOnFail: true })
      .catch((error) => console.error('[ANALYTICS ROLLUP WORKER] Failed to schedule repeatable rollup job:', error));

    analyticsRollupWorker.on('error', (error) => console.error('[ANALYTICS ROLLUP WORKER] Error:', error));
    analyticsRollupWorker.on('failed', (job, err) => console.error(`[ANALYTICS ROLLUP WORKER] Job ${job?.id} failed:`, err));
    analyticsRollupWorker.on('completed', (job, result) => console.log(`[ANALYTICS ROLLUP WORKER] Job ${job.id} completed:`, result));
  }

  return { resumeWorker: worker, screeningWorker, assessmentCompletionWorker, callInitiationWorker, interviewTranscriptWorker, bulkActionsWorker, analyticsRollupWorker };
}