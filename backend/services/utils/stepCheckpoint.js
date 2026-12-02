/**
 * Step-level checkpointing for pipeline workflows.
 *
 * BullMQ retries a failed job by re-running its whole processor function
 * from the top (attempts: 3 on every queue, see scripts/queue/queues.js).
 * Without this, a failure after an expensive third-party call (resume
 * extraction, an AI call, a Codex/Recall.ai fetch) discards that work and
 * repeats it on every retry. This persists each checkpointed step's output
 * on the LevelAttempt so a retry can skip straight past steps that already
 * succeeded.
 *
 * Uses the same LevelAttempt.metaData read-modify-write pattern as
 * deductCreditOncePerJob (./creditManager.js) — no schema migration.
 */

/**
 * Run `runStep` once per (attemptId, stepKey) pair. If that step already
 * has a cached result, returns it without calling `runStep` again.
 *
 * @param {object} prismaClient
 * @param {number|null} attemptId - LevelAttempt id, or null to skip caching entirely
 * @param {string} stepKey - unique step name within this pipeline (e.g. 'AI_ANALYSIS')
 * @param {() => Promise<any>} runStep
 * @returns {Promise<any>}
 */
export async function runCheckpointedStep(prismaClient, attemptId, stepKey, runStep) {
    if (!attemptId) {
        return runStep();
    }

    const attempt = await prismaClient.levelAttempt.findUnique({
        where: { id: attemptId },
        select: { metaData: true }
    });

    const cached = attempt?.metaData?.stepCheckpoints?.[stepKey];
    if (cached) {
        return cached.output;
    }

    const output = await runStep();

    const metaData = attempt?.metaData || {};
    await prismaClient.levelAttempt.update({
        where: { id: attemptId },
        data: {
            metaData: {
                ...metaData,
                stepCheckpoints: {
                    ...(metaData.stepCheckpoints || {}),
                    [stepKey]: { output, completedAt: new Date().toISOString() }
                }
            }
        }
    });

    return output;
}

/**
 * Returns the LevelAttempt if it already reached COMPLETED (e.g. a prior
 * attempt finished the workflow but the job still got retried afterward),
 * so the caller can short-circuit instead of re-running everything.
 *
 * @param {object} prismaClient
 * @param {number|null} attemptId
 * @returns {Promise<object|null>}
 */
export async function findAttemptIfCompleted(prismaClient, attemptId) {
    if (!attemptId) return null;

    const attempt = await prismaClient.levelAttempt.findUnique({
        where: { id: attemptId }
    });

    return attempt?.status === 'COMPLETED' ? attempt : null;
}
