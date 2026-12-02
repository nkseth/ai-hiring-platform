import {
  resumeQueue,
  screeningQueue,
  assessmentCompletionQueue,
  callInitiationQueue,
  interviewTranscriptQueue,
  bulkActionsQueue
} from './queues.js';

/**
 * Schedule a job with delay
 */
export async function scheduleJob(data, delay) {
  return resumeQueue.add('process-resume', data, {
    delay: delay,
    priority: data.priority || 2,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: true,
    removeOnFail: true,
  });
}

/**
 * Add a resume processing job to the queue
 */
export async function addResumeProcessingJob(data) {
  const job = await resumeQueue.add('process-resume', data, {
    priority: data.priority || 2,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      age: 3600,
      count: 100
    },
    removeOnFail: {
      age: 86400,
      count: 50
    },
    timeout: 300000,
    failParentOnFailure: true
  });
  console.log('[BULLMQ] Added resume processing job to queue:', {
    jobId: job.id,
    queue: job.queue.name,
    data: job.data
  });
  return {
    id: job.id,
    status: 'QUEUED',
    type: 'RESUME_ANALYSIS',
  };
}

/**
 * Add a candidate screening job to the queue
 */
export async function addCandidateScreeningJob(data, prisma) {
  const job = await screeningQueue.add('candidate-screening', data, {
    priority: data.priority || 2,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      age: 3600,
      count: 100
    },
    removeOnFail: {
      age: 86400,
      count: 50
    },
    timeout: 300000,
    failParentOnFailure: true
  });

  console.log('[BULLMQ] Added candidate screening job to queue:', job);
  return {
    id: job.id,
    status: 'QUEUED',
    type: 'CANDIDATE_SCREENING',
    analysisQueueId: data.queueId
  };
}

/**
 * Add an assessment completion job to the queue
 */
export async function addAssessmentCompletionJob(data, prisma) {
  const job = await assessmentCompletionQueue.add('process-assessment-completion', data, {
    priority: data.priority || 2,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      age: 3600,
      count: 100
    },
    removeOnFail: {
      age: 86400,
      count: 50
    },
    timeout: 300000,
    failParentOnFailure: true
  });

  console.log('[BULLMQ] Added assessment completion job to queue:', job);
  return {
    id: job.id,
    status: 'QUEUED',
    type: 'ASSESSMENT_COMPLETION',
    analysisQueueId: data.queueId
  };
}

/**
 * Add an interview transcript processing job to the queue
 */
export async function addInterviewTranscriptProcessingJob(data) {
  const job = await interviewTranscriptQueue.add('process-interview-transcript', data, {
    priority: data.priority || 2,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      age: 3600,
      count: 100
    },
    removeOnFail: {
      age: 86400,
      count: 50
    },
    timeout: 300000,
    failParentOnFailure: true
  });

  console.log('[BULLMQ] Added interview transcript processing job to queue:', {
    jobId: job.id,
    queue: job.queue.name,
    levelAttemptId: data.levelAttemptId,
    candidateId: data.candidateId,
    payloadJobId: data.jobId
  });

  return {
    id: job.id,
    status: 'QUEUED',
    type: 'INTERVIEW_TRANSCRIPT_PROCESSING',
    levelAttemptId: data.levelAttemptId
  };
}

/**
 * Add a delayed call initiation job to the queue
 */
export async function addDelayedCallInitiationJob(data, delay) {
  const job = await callInitiationQueue.add('delayed-call-initiation', data, {
    delay: delay,
    priority: data.priority || 1,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      age: 3600,
      count: 100
    },
    removeOnFail: {
      age: 86400,
      count: 50
    },
    timeout: 300000
  });

  console.log('[BULLMQ] Added delayed call initiation job to queue:', {
    jobId: job.id,
    queue: job.queue.name,
    attemptId: data.attemptId,
    candidateId: data.candidateId,
    delay: delay,
    scheduledFor: new Date(Date.now() + delay).toISOString()
  });

  return {
    id: job.id,
    status: 'DELAYED',
    type: 'CALL_INITIATION',
    attemptId: data.attemptId,
    candidateId: data.candidateId,
    scheduledFor: new Date(Date.now() + delay).toISOString()
  };
}

/**
 * Get job status
 */
export async function getJobStatus(jobId) {
  const queues = [
    resumeQueue,
    screeningQueue,
    assessmentCompletionQueue,
    callInitiationQueue,
    interviewTranscriptQueue,
    bulkActionsQueue
  ];

  for (const queue of queues) {
    const job = await queue.getJob(jobId);

    if (!job) {
      continue;
    }

    const state = await job.getState();

    return {
      id: job.id,
      status: mapBullStateToStatus(state),
      progress: job.progress,
      data: job.data,
      error: job.failedReason,
      attempts: job.attemptsMade,
      createdAt: job.timestamp,
      processedAt: job.processedOn,
      finishedAt: job.finishedOn,
    };
  }

  return null;
}

function mapBullStateToStatus(state) {
  const stateMap = {
    'waiting': 'PENDING',
    'active': 'PROCESSING',
    'completed': 'COMPLETED',
    'failed': 'FAILED',
    'delayed': 'SCHEDULED',
    'paused': 'PAUSED',
  };

  return stateMap[state] || 'UNKNOWN';
}

/**
 * Get the call initiation queue instance
 */
export function getCallInitiationQueue() {
  return callInitiationQueue;
}

/**
 * Add a bulk action job to the queue
 */
export async function addBulkActionJob(data, opts = {}) {
  const jobId = `bulk-${data.bulkActionId}-${Date.now()}`;

  const job = await bulkActionsQueue.add('process-bulk-action', data, {
    jobId,
    ...opts,
  });

  console.log(`[BULK ACTIONS] Job ${job.id} queued for bulkAction ${data.bulkActionId}`);
  return job;
}

/**
 * Cancel a scheduled call initiation job and update AnalysisQueue
 */
export async function cancelCallInitiationJob(bullJobId, prisma, reason = 'Cancelled by user') {
  try {
    const job = await callInitiationQueue.getJob(bullJobId);
    
    if (!job) {
      console.warn(`[BULLMQ] Job ${bullJobId} not found in call initiation queue`);
      return {
        success: false,
        error: 'Job not found',
        bullJobId
      };
    }

    const state = await job.getState();
    console.log(`[BULLMQ] Attempting to cancel job ${bullJobId} with state: ${state}`);

    if (state === 'completed' || state === 'failed') {
      console.warn(`[BULLMQ] Job ${bullJobId} is already ${state}, cannot cancel`);
      return {
        success: false,
        error: `Job already ${state}`,
        bullJobId,
        state
      };
    }

    await job.remove();
    
    console.log(`[BULLMQ] Successfully cancelled job ${bullJobId}`);
    
    if (prisma) {
      try {
        const analysisEntry = await prisma.analysisQueue.findFirst({
          where: { bullJobId }
        });

        if (analysisEntry) {
          await prisma.analysisQueue.update({
            where: { id: analysisEntry.id },
            data: {
              status: 'FAILED',
              error: reason,
              completedAt: new Date()
            }
          });
          console.log(`[BULLMQ] Updated AnalysisQueue entry ${analysisEntry.id} to FAILED`);
        }
      } catch (dbError) {
        console.error(`[BULLMQ] Error updating AnalysisQueue for job ${bullJobId}:`, dbError);
      }
    }
    
    return {
      success: true,
      bullJobId,
      previousState: state,
      message: 'Call initiation job cancelled successfully',
      reason
    };
  } catch (error) {
    console.error(`[BULLMQ] Error cancelling job ${bullJobId}:`, error);
    return {
      success: false,
      error: error.message,
      bullJobId
    };
  }
}