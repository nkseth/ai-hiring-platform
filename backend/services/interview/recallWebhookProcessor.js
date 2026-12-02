/**
 * Business logic for the Recall.ai interview-transcript webhook, extracted
 * out of routers/interview/routes.js so it can be called from the
 * direct Fastify route.
 *
 * Idempotent per (attemptId, transcriptId) — or per svix-id when Svix headers
 * were present at the point of verification — via the WebhookEvent unique
 * constraint (same P2002-based pattern as routers/auth/routes.js).
 *
 * By design this always responds with statusCode 200 for handled cases (even
 * failures), matching the original handler's intent of stopping Recall.ai
 * from retrying pointlessly — Recall.ai doesn't retry anyway, but the response
 * shape is preserved for compatibility with the existing route/tests.
 */

/**
 * @param {object} prisma
 * @param {object} body - parsed Recall.ai webhook payload
 * @param {string|null} svixId - the svix-id header, when Svix signature verification ran
 * @returns {Promise<{statusCode: number, body: object}>}
 */
export async function processRecallWebhookEvent(prisma, body, svixId = null) {
    let transcriptProcessingResult = null;
    let levelAttemptId = null;
    let candidateId = null;
    let jobId = null;
    let organizationId = null;
    let rawDataUpdated = false;

    try {
        levelAttemptId = body?.data?.bot?.metadata?.attemptId;
        const transcriptId = body?.data?.transcript?.id;

        console.log(`[INTERVIEW WEBHOOK] Received — attemptId: ${levelAttemptId || 'MISSING'}, transcriptId: ${transcriptId || 'MISSING'}`);

        if (!levelAttemptId) {
            console.error('[INTERVIEW WEBHOOK] ❌ Missing attemptId in bot metadata — cannot route webhook to attempt');
            return {
                statusCode: 200,
                body: {
                    success: true,
                    message: 'Webhook received but missing attemptId in bot metadata — skipped processing',
                    transcriptProcessing: {
                        success: false,
                        error: 'Missing attemptId in bot metadata. Bot may not have been configured correctly.',
                        rawPayloadKeys: body?.data ? Object.keys(body.data) : [],
                        botMetadata: body?.data?.bot?.metadata || null
                    }
                }
            };
        }

        if (!transcriptId) {
            console.warn(`[INTERVIEW WEBHOOK] ⚠️ No transcript ID for attemptId ${levelAttemptId} — this may be a bot status update, not a transcript event`);
            try {
                await prisma.levelAttempt.update({
                    where: { id: parseInt(levelAttemptId, 10) },
                    data: { rawData: body }
                });
                console.log(`[INTERVIEW WEBHOOK] Stored non-transcript webhook data for attemptId: ${levelAttemptId}`);
            } catch (updateError) {
                console.error(`[INTERVIEW WEBHOOK] Failed to store webhook data:`, updateError.message);
            }

            return {
                statusCode: 200,
                body: {
                    success: true,
                    message: 'Webhook received but no transcript ID — stored as status update',
                    transcriptProcessing: {
                        success: false,
                        error: 'No transcript ID in webhook — skipped AI processing',
                        attemptId: levelAttemptId
                    }
                }
            };
        }

        const dedupKey = svixId || `${levelAttemptId}:${transcriptId}`;
        try {
            await prisma.webhookEvent.create({ data: { provider: 'RECALL_AI', dedupKey, payload: body } });
        } catch (err) {
            if (err.code === 'P2002') {
                console.log(`[INTERVIEW WEBHOOK] Duplicate delivery for ${dedupKey} — already processed, skipping`);
                return {
                    statusCode: 200,
                    body: {
                        success: true,
                        message: 'Already processed',
                        transcriptProcessing: { success: true, attemptId: levelAttemptId, alreadyProcessed: true }
                    }
                };
            }
            throw err;
        }

        try {
            const levelAttempt = await prisma.levelAttempt.update({
                where: { id: parseInt(levelAttemptId, 10) },
                data: { rawData: body },
                include: {
                    stageProgress: {
                                include: {
                                    candidateProgress: {
                                        include: { jobUser: { include: { job: true } } }
                                    }
                                }
                            }
                }
            });

            if (levelAttempt) {
                candidateId = levelAttempt.stageProgress.candidateProgress.jobUser.id;
                jobId = levelAttempt.stageProgress.candidateProgress.jobUser.jobId;
                organizationId = levelAttempt.stageProgress.candidateProgress.jobUser.job?.organizationId;
                rawDataUpdated = true;

                console.log(`Successfully updated rawData for levelAttemptId: ${levelAttemptId}`);
            }
        } catch (updateError) {
            console.error(`Failed to update rawData for levelAttemptId ${levelAttemptId}:`, updateError.message);
        }

        if (!candidateId || !jobId) {
            console.error(`[INTERVIEW WEBHOOK] ⚠️ Missing required data for processing job — attemptId: ${levelAttemptId}, candidateId: ${candidateId}, jobId: ${jobId}`);
            transcriptProcessingResult = {
                success: false,
                error: 'Missing required identifiers (candidateId or jobId). Raw data stored but processing job not queued.',
                attemptId: levelAttemptId,
                rawDataUpdated
            };
        } else {
            try {
                const { addInterviewTranscriptProcessingJob } = await import('../../scripts/bullQueueService.js');

                const queueJob = await addInterviewTranscriptProcessingJob({
                    webhookData: body,
                    levelAttemptId: parseInt(levelAttemptId, 10),
                    candidateId,
                    jobId,
                    organizationId,
                    priority: 2
                });

                transcriptProcessingResult = {
                    success: true,
                    message: 'Interview transcript processing job queued successfully',
                    queueJobId: queueJob.id,
                    attemptId: levelAttemptId,
                    rawDataUpdated,
                    status: 'QUEUED'
                };

                console.log(`Interview transcript processing job queued: ${queueJob.id} for levelAttemptId: ${levelAttemptId}`);
            } catch (queueError) {
                console.error('Failed to queue interview transcript processing job:', queueError.message);
                transcriptProcessingResult = {
                    success: false,
                    error: `Failed to queue processing job: ${queueError.message}`,
                    attemptId: levelAttemptId,
                    rawDataUpdated
                };
            }
        }
    } catch (error) {
        console.error('Error in webhook processing:', error.message);
        transcriptProcessingResult = {
            success: false,
            error: `Webhook processing error: ${error.message}`,
            attemptId: levelAttemptId,
            rawDataUpdated
        };
    }

    return {
        statusCode: 200,
        body: { success: true, message: 'Webhook processed successfully', transcriptProcessing: transcriptProcessingResult }
    };
}
