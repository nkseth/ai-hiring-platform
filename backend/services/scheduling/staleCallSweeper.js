/**
 * Fails screening call attempts that will never get a result:
 *  - IN_PROGRESS: the call was placed but ElevenLabs' result webhook never arrived
 *    (outage, signature failure, our server down at delivery time).
 *  - SCHEDULED: the attempt exists but its delayed job was lost, so nothing will run it.
 * A late webhook can still complete a FAILED attempt, so this is safe to run optimistically.
 */
const IN_PROGRESS_MAX_MS = 60 * 60 * 1000;
const SCHEDULED_MAX_MS = 2 * 60 * 60 * 1000;

export async function failStaleCallAttempts(prisma) {
  const now = Date.now();
  const stale = await prisma.levelAttempt.findMany({
    where: {
      stageProgress: { stageType: 'SCREENING' },
      OR: [
        { status: 'IN_PROGRESS', startedAt: { lt: new Date(now - IN_PROGRESS_MAX_MS) } },
        { status: 'SCHEDULED', scheduledAt: { lt: new Date(now - SCHEDULED_MAX_MS) } }
      ]
    },
    select: { id: true, status: true },
    take: 100
  });

  for (const { id, status } of stale) {
    const reason = status === 'IN_PROGRESS'
      ? 'No call result was received from the calling service. The call may not have connected — please retry the screening.'
      : 'The scheduled call never started. Please retry the screening.';

    // Guard on status so a result that landed meanwhile is not overwritten.
    const { count } = await prisma.levelAttempt.updateMany({
      where: { id, status },
      data: { status: 'FAILED', completedAt: new Date(), summaryFeedback: reason, feedbackNotes: reason }
    });
    if (count === 0) continue;

    await prisma.analysisQueue.updateMany({
      where: { attemptId: id, type: 'SCREENING_ANALYSIS', status: { in: ['PENDING', 'PROCESSING'] } },
      data: { status: 'FAILED', error: reason, completedAt: new Date() }
    });
    console.warn(`[STALE CALL SWEEPER] Attempt ${id} (${status}) marked FAILED`);
  }

  return { swept: stale.length };
}
