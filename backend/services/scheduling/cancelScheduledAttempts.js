/**
 * Cancel pending scheduled calls on a stage.
 *
 * A scheduled screening/call is a LevelAttempt with status 'SCHEDULED' plus a
 * delayed BullMQ call-initiation job (tracked via AnalysisQueue) and, when it
 * came from a candidate reschedule, a CandidateRescheduling record. When a stage
 * is skipped (or otherwise closed early) none of that is torn down, so the
 * auto-call still fires later against a candidate who has already moved on.
 *
 * This is the single place that unwinds all three. Safe to call for any stage
 * type and any stage state — it no-ops when there are no SCHEDULED attempts.
 * Do NOT call this inside a prisma.$transaction: it performs Redis/BullMQ I/O.
 */

import { updateLevelAttemptStatus } from '../utils/attemptService.js';
import { getLogger } from '../logging/logger.js';

const logger = getLogger('scheduling', 'cancelScheduledAttempts');

export async function cancelScheduledAttemptsForStage(
  prisma,
  stageProgressId,
  { reason = 'Stage skipped', cancelledBy = null } = {}
) {
  const scheduled = await prisma.levelAttempt.findMany({
    where: { stageProgressId, status: 'SCHEDULED' },
    select: { id: true },
  });

  if (scheduled.length === 0) return { cancelled: 0 };

  for (const attempt of scheduled) {
    // Kill the delayed BullMQ job via its AnalysisQueue entry.
    // Import lazily and only when there's a job to cancel — pulling in the
    // queue module eagerly opens a Redis connection we otherwise don't need.
    try {
      const analysisEntry = await prisma.analysisQueue.findFirst({
        where: { attemptId: attempt.id, status: 'PENDING' },
      });
      if (analysisEntry?.bullJobId) {
        const { cancelCallInitiationJob } = await import('../../scripts/bullQueueService.js');
        await cancelCallInitiationJob(analysisEntry.bullJobId, prisma, reason);
      }
    } catch (err) {
      logger.error({ err, attemptId: attempt.id }, 'Failed to cancel BullMQ job for skipped stage');
    }

    // Mark the attempt cancelled
    try {
      await updateLevelAttemptStatus(prisma, attempt.id, 'CANCELED', {
        reason,
        cancelledBy,
        cancelledAt: new Date().toISOString(),
      });
    } catch (err) {
      logger.error({ err, attemptId: attempt.id }, 'Failed to mark scheduled attempt cancelled');
    }

    // Close any open rescheduling record
    try {
      const rec = await prisma.candidateRescheduling.findFirst({
        where: { scheduledAttemptId: attempt.id, status: 'SCHEDULED' },
      });
      if (rec) {
        await prisma.candidateRescheduling.update({
          where: { id: rec.id },
          data: { status: 'CANCELLED', notes: `${rec.notes || ''}\nCancelled: ${reason}` },
        });
      }
    } catch (err) {
      logger.error({ err, attemptId: attempt.id }, 'Failed to update rescheduling record');
    }
  }

  logger.info({ stageProgressId, cancelled: scheduled.length, reason }, 'Cancelled scheduled attempts for skipped stage');
  return { cancelled: scheduled.length };
}
