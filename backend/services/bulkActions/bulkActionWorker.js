/**
 * Bulk Actions Worker
 * Processes bulk action jobs from the BullMQ queue.
 * Each candidate is processed independently — individual failures don't stop the batch.
 */

import { actionHandlers } from './handlers/index.js';
import { getLogger } from '../logging/logger.js';
const logger = getLogger('bulkActions', 'bulkActionWorker');

/**
 * Process a single bulk action job
 * Called by the BullMQ worker when a job is dequeued.
 */
export async function processBulkAction(job, prisma, fastify = null) {
  const { bulkActionId } = job.data;

  const bulkAction = await prisma.bulkAction.findUnique({
    where: { id: bulkActionId },
  });

  if (!bulkAction) {
    throw new Error(`Bulk action ${bulkActionId} not found`);
  }

  if (bulkAction.status === 'CANCELLED') {
    return { status: 'CANCELLED', bulkActionId };
  }

  // Get handler for this action type
  const handler = actionHandlers[bulkAction.actionType];
  if (!handler) {
    await prisma.bulkAction.update({
      where: { id: bulkActionId },
      data: { status: 'FAILED', errors: [{ error: `Unknown action type: ${bulkAction.actionType}` }] },
    });
    throw new Error(`No handler for action type: ${bulkAction.actionType}`);
  }

  // Fetch all candidates
  const candidates = await prisma.jobUser.findMany({
    where: {
      id: { in: bulkAction.candidateIds },
      deletedAt: null,
    },
  });

  // Handle empty candidate list (all deleted or none matched)
  if (candidates.length === 0) {
    logger.warn(`[BULK ACTION] No eligible candidates found for bulk action ${bulkActionId}`);
    await prisma.bulkAction.update({
      where: { id: bulkActionId },
      data: {
        status: 'COMPLETED',
        totalCount: 0,
        processedCount: 0,
        successCount: 0,
        failedCount: 0,
        errors: [{ error: 'No eligible candidates found (all may have been deleted)', timestamp: new Date().toISOString() }],
        startedAt: new Date(),
        completedAt: new Date(),
      },
    });
    return { bulkActionId, status: 'COMPLETED', successCount: 0, failedCount: 0, totalProcessed: 0 };
  }

  // Mark as in progress
  await prisma.bulkAction.update({
    where: { id: bulkActionId },
    data: {
      status: 'IN_PROGRESS',
      totalCount: candidates.length,
      startedAt: new Date(),
    },
  });

  const context = { prisma, fastify };
  const errors = [];
  let successCount = 0;
  const PROGRESS_BATCH_SIZE = 10;

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];

    // Check if cancelled mid-run (every 10 candidates)
    if (i > 0 && i % PROGRESS_BATCH_SIZE === 0) {
      const current = await prisma.bulkAction.findUnique({
        where: { id: bulkActionId },
        select: { status: true },
      });
      if (current?.status === 'CANCELLED') {
        break;
      }
    }

    try {
      const result = await handler(candidate, bulkAction.actionConfig, bulkAction, context);
      successCount++;

    } catch (error) {
      logger.error(`[BULK ACTION] Error processing candidate ${candidate.id}:`, error.message);
      errors.push({
        candidateId: candidate.id,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }

    // Batch progress updates every PROGRESS_BATCH_SIZE candidates or on the last candidate
    const isLastCandidate = i === candidates.length - 1;
    if (isLastCandidate || (i + 1) % PROGRESS_BATCH_SIZE === 0) {
      await prisma.bulkAction.update({
        where: { id: bulkActionId },
        data: {
          processedCount: i + 1,
          successCount,
          failedCount: errors.length,
        },
      });

      // Report progress to BullMQ
      const progressPercent = ((i + 1) / candidates.length) * 100;
      await job.updateProgress(progressPercent);
    }
  }

  // Determine final status
  let finalStatus;
  if (errors.length === candidates.length) {
    finalStatus = 'FAILED';
  } else if (errors.length > 0) {
    finalStatus = 'COMPLETED'; // Partial success
  } else {
    finalStatus = 'COMPLETED';
  }

  await prisma.bulkAction.update({
    where: { id: bulkActionId },
    data: {
      status: finalStatus,
      successCount,
      failedCount: errors.length,
      processedCount: successCount + errors.length,
      errors: errors.length > 0 ? errors : undefined,
      completedAt: new Date(),
    },
  });

  return {
    bulkActionId,
    status: finalStatus,
    successCount,
    failedCount: errors.length,
    totalProcessed: successCount + errors.length,
  };
}
