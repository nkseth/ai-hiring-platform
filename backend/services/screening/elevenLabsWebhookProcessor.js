/**
 * Business logic for the ElevenLabs screening-call webhook, extracted out of
 * routers/candidates/conversationRouter.js so it can be called from the
 * direct Fastify route.
 *
 * Idempotent per attempt+event-kind via the WebhookEvent unique constraint
 * (same P2002-based pattern as routers/auth/routes.js's duplicate-email check).
 * A P2002 on WebhookEvent is only treated as fully-done when analysis is
 * already queued — otherwise a failed attempt after the insert would skip
 * retries and never enqueue screening.
 */
import * as Sentry from '@sentry/node';
import { analysisAlreadyQueued, upsertOpenAnalysisQueue } from '../utils/upsertOpenAnalysisQueue.js';

/** ElevenLabs couldn't run our agent (deleted/disabled/quota). Our fault, not the candidate's. */
export function isAgentUnavailable(reason) {
    const r = String(reason || '').toLowerCase();
    return r.includes('agent') && r.includes('not available');
}

/**
 * @param {string} terminationReason
 * @param {boolean} callSuccessful
 * @param {Array} transcript
 * @param {number} callDuration
 * @returns {{outcome: string, shouldProcess: boolean, failureReason: string|null}}
 */
function determineCallOutcome(terminationReason, callSuccessful, transcript, callDuration) {
    const hasTranscript = transcript && transcript.length > 0;
    const reason = terminationReason?.toLowerCase() || '';

    const isNoAnswer = reason.includes('no_answer') || reason.includes('busy') || reason.includes('timeout');
    // A very short call only counts as "never connected" when the candidate said nothing; if they
    // spoke (even "no, not interested") there is something for the AI to analyse.
    const hasCandidateSpeech = Array.isArray(transcript)
        && transcript.some((t) => t?.role === 'user' && String(t?.message || '').trim());
    const isShortCall = callDuration !== null && callDuration < 10 && !hasCandidateSpeech;
    const isNetworkFailure = reason.includes('network_error') || reason.includes('failed') ||
        reason.includes('canceled') || reason.includes('rejected') ||
        reason.includes('invalid_number');

    let outcome, shouldProcess, failureReason = null;

    if (isNoAnswer || isNetworkFailure || isShortCall) {
        outcome = 'FAILED_TO_CONNECT';
        shouldProcess = false;

        if (isNoAnswer) {
            failureReason = 'User did not answer the call';
        } else if (isShortCall) {
            failureReason = `Call too short (${callDuration}s) - likely immediate hangup`;
        } else if (isNetworkFailure) {
            failureReason = `Technical failure: ${terminationReason}`;
        }
    } else if (hasTranscript) {
        outcome = 'COMPLETED_WITH_TRANSCRIPT';
        shouldProcess = true;
    } else {
        outcome = 'COMPLETED_NO_TRANSCRIPT';
        shouldProcess = false;
        failureReason = 'Call completed but no transcript available for analysis';
    }

    return { outcome, shouldProcess, failureReason };
}

function generateFailureMessage(failureReason) {
    const reason = failureReason?.toLowerCase() || 'unknown';
    const timestamp = new Date().toISOString();

    const messageMap = {
        'no-answer': 'Call not answered - The candidate did not pick up the call',
        'busy': "Line busy - The candidate's phone line was busy",
        'unknown': 'Call failed - An unknown error occurred during call initiation'
    };

    const userMessage = messageMap[reason] || `Call initiation failed - ${failureReason}`;
    return `${userMessage} at ${timestamp}`;
}

function generateCompletionFeedback(outcome, callDuration, callSuccessful, terminationReason, transcript) {
    let feedback = `Call processed at ${new Date().toISOString()}`;

    if (callDuration) {
        const minutes = Math.floor(callDuration / 60);
        const seconds = callDuration % 60;
        feedback += ` - Duration: ${minutes}m ${seconds}s`;
    }

    switch (outcome) {
        case 'COMPLETED_WITH_TRANSCRIPT':
            feedback += ` - Status: Call completed with ${transcript?.length || 0} transcript entries, processing analysis`;
            break;
        case 'COMPLETED_NO_TRANSCRIPT':
            feedback += ` - Status: Call completed but no transcript available`;
            break;
        case 'FAILED_TO_CONNECT':
            feedback += ` - Status: Failed to connect (${terminationReason})`;
            break;
        default:
            feedback += ` - Status: ${callSuccessful ? 'Successful' : 'Unsuccessful'}`;
    }

    if (terminationReason) {
        feedback += ` - Ended: ${terminationReason}`;
    }

    return feedback;
}

async function processCallInitiationFailure(prisma, data) {
    const callSid = data.data?.metadata?.body?.CallSid;
    const conversationId = data.data?.conversation_id;
    const failureReason = data.data?.failure_reason;

    if (!callSid && !conversationId) {
        console.error('[ELEVENLABS WEBHOOK] call_initiation_failure has neither CallSid nor conversation_id', { event: data });
        return { statusCode: 200, body: { success: false, message: 'No CallSid or conversation_id in failure event' } };
    }

    // callSid/conversation_id are saved only after the outbound-call API returns, so a very fast
    // failure webhook can arrive first — give it a moment.
    const where = { OR: [
        ...(callSid ? [{ metaData: { path: ['callSid'], equals: callSid } }] : []),
        ...(conversationId ? [{ metaData: { path: ['conversation_id'], equals: conversationId } }] : [])
    ] };
    let attempt = null;
    for (let i = 0; i < 3 && !attempt; i++) {
        if (i > 0) await new Promise((r) => setTimeout(r, 1000));
        attempt = await prisma.levelAttempt.findFirst({ where });
    }

    // Answer 200 even when not found: non-2xx responses count toward ElevenLabs auto-disabling the
    // webhook, and an unmatched attempt is still closed by the stale-call sweeper.
    if (!attempt) {
        console.warn('[ELEVENLABS WEBHOOK] call_initiation_failure for unknown attempt', { callSid, conversationId, failureReason });
        return { statusCode: 200, body: { success: false, message: 'Attempt not found for this call' } };
    }

    if (attempt.status === 'CANCELED' || attempt.status === 'CANCELLED') {
        return { statusCode: 200, body: { success: true, message: 'Attempt was cancelled, failure ignored', attemptId: attempt.id } };
    }

    const dedupKey = `${attempt.id}:call_initiation_failure`;
    try {
        await prisma.webhookEvent.create({ data: { provider: 'ELEVENLABS', dedupKey, payload: data } });
    } catch (err) {
        if (err.code === 'P2002') {
            console.log(`[ELEVENLABS WEBHOOK] Duplicate delivery for ${dedupKey} — already processed, skipping`);
            return { statusCode: 202, body: { success: true, message: 'Already processed', attemptId: attempt.id } };
        }
        throw err;
    }

    const failureMessage = generateFailureMessage(failureReason);

    await prisma.levelAttempt.update({
        where: { id: attempt.id },
        data: {
            status: 'FAILED',
            completedAt: new Date(),
            summaryFeedback: failureMessage,
            rawData: {
                ...attempt.rawData,
                callInitiationFailure: {
                    type: data.type,
                    failureReason,
                    eventTimestamp: data.event_timestamp,
                    metadata: data.data?.metadata,
                    fullWebhookData: data
                }
            }
        }
    });

    await notifyScreeningFailed(prisma, attempt.id, failureMessage);

    return {
        statusCode: 200,
        body: { success: true, message: 'Call initiation failure processed', attemptId: attempt.id, failureReason }
    };
}

/**
 * The call was never placed because ElevenLabs couldn't run the agent. Don't queue screening
 * (so no credit is charged and no "technical difficulties" email reaches a candidate who was
 * never called); mark the attempt FAILED so recruiters can reschedule it, and alert the team.
 */
async function processAgentUnavailable(prisma, data, attemptId, reason) {
    const attempt = await prisma.levelAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt) {
        return { statusCode: 404, body: { success: false, message: 'Attempt not found' } };
    }
    if (['CANCELED', 'CANCELLED', 'FAILED', 'COMPLETED'].includes(attempt.status)) {
        return { statusCode: 200, body: { success: true, message: `Attempt already ${attempt.status}, ignored`, attemptId } };
    }

    const agentId = data.data?.agent_id;
    Sentry.captureMessage('ElevenLabs agent unavailable — screening call not placed', {
        level: 'error',
        tags: { elevenlabs_agent_unavailable: true, agent_id: agentId },
        extra: { attemptId, conversationId: data.data?.conversation_id, reason }
    });
    console.error('[ELEVENLABS WEBHOOK] Agent unavailable', { attemptId, agentId, reason });

    await prisma.levelAttempt.update({
        where: { id: attemptId },
        data: {
            status: 'FAILED',
            completedAt: new Date(),
            summaryFeedback: `System issue — screening call was not placed (AI agent unavailable). Please reschedule. ${new Date().toISOString()}`,
            rawData: {
                ...(attempt.rawData || {}),
                outcome: 'AGENT_UNAVAILABLE',
                terminationReason: reason,
                agentId,
                rawWebhookData: JSON.stringify(data)
            }
        }
    });

    await notifyScreeningFailed(prisma, attemptId, 'Screening call could not be placed (system issue). Please reschedule.');

    return { statusCode: 200, body: { success: true, message: 'Agent unavailable — attempt marked FAILED', attemptId, outcome: 'AGENT_UNAVAILABLE' } };
}

/** Push the failure to the open recruiter UI so it doesn't sit on "in progress" until a refresh. */
async function notifyScreeningFailed(prisma, attemptId, message) {
    try {
        const attempt = await prisma.levelAttempt.findUnique({
            where: { id: attemptId },
            select: { stageProgress: { select: { candidateProgress: { select: { jobUser: { select: { id: true, jobId: true } } } } } } }
        });
        const jobUser = attempt?.stageProgress?.candidateProgress?.jobUser;
        if (!jobUser) return;
        const { publishJobUpdateToRedis } = await import('../utils/common.js');
        await publishJobUpdateToRedis(jobUser.jobId, {
            progressPercent: 0,
            eventType: 'SCREENING',
            status: 'FAILED',
            message,
            candidateId: jobUser.id
        });
    } catch (err) {
        console.error('[ELEVENLABS WEBHOOK] Failed to notify UI', { attemptId, err: err?.message });
    }
}

async function processTranscriptCompletion(prisma, data) {
    const attemptId = data.data.conversation_initiation_client_data?.dynamic_variables?.attemptId;
    const candidateId = data.data.conversation_initiation_client_data?.dynamic_variables?.candidateId;
    const jobId = data.data.conversation_initiation_client_data?.dynamic_variables?.jobId;
    const organizationId = data.data.conversation_initiation_client_data?.dynamic_variables?.organizationId;

    if (!attemptId || !candidateId || !jobId) {
        return {
            statusCode: 400,
            body: { success: false, message: 'Missing required fields in webhook payload (attemptId, candidateId, jobId)' }
        };
    }

    const dedupKey = `${attemptId}:transcript`;
    let isRedelivery = false;
    try {
        await prisma.webhookEvent.create({ data: { provider: 'ELEVENLABS', dedupKey, payload: data } });
    } catch (err) {
        if (err.code !== 'P2002') throw err;
        isRedelivery = true;
        console.log(`[ELEVENLABS WEBHOOK] Duplicate delivery for ${dedupKey} — checking whether analysis was queued`);
    }

    const transcript = Array.isArray(data.data.transcript)
        ? data.data.transcript.map((t) => ({
            message: t.message,
            time_in_call_secs: t.time_in_call_secs,
            role: t.role,
            interrupted: t.interrupted
        }))
        : [];

    const transcriptSummary = data.data.analysis?.transcript_summary || null;
    const callSuccessful = data.data.analysis?.call_successful || null;
    const feedback = data.data.metadata?.feedback || null;
    const callDuration = data.data.metadata?.call_duration_secs || null;
    const terminationReason = data.data.metadata?.termination_reason || null;
    const endCallReason = data.data.metadata?.end_call_reason || terminationReason;

    if (isAgentUnavailable(terminationReason || endCallReason || data.data.metadata?.error?.reason)) {
        return processAgentUnavailable(prisma, data, Number(attemptId), terminationReason || endCallReason);
    }

    const { outcome, shouldProcess, failureReason } = determineCallOutcome(terminationReason || endCallReason, callSuccessful, transcript, callDuration);

    const existingAttempt = await prisma.levelAttempt.findUnique({
        where: { id: Number(attemptId) },
        include: {
            stageProgress: {
                        include: {
                            candidateProgress: {
                                include: { jobUser: { include: { job: { include: { organization: true } } } } }
                            }
                        }
                    }
        }
    });

    if (!existingAttempt) {
        // 200, not 404: redelivery can't fix a missing attempt, and failures count toward auto-disable.
        console.warn('[ELEVENLABS WEBHOOK] Transcript for unknown attempt', { attemptId });
        return { statusCode: 200, body: { success: false, message: 'Attempt not found' } };
    }

    // A recruiter cancelled this attempt; don't resurrect it or spend credits analysing it.
    if (existingAttempt.status === 'CANCELED' || existingAttempt.status === 'CANCELLED') {
        console.log(`[ELEVENLABS WEBHOOK] Attempt ${attemptId} was cancelled — ignoring transcript`);
        return { statusCode: 200, body: { success: true, message: 'Attempt was cancelled, transcript ignored', attemptId } };
    }

    const orgData = existingAttempt?.stageProgress?.candidateProgress?.jobUser?.job?.organization;
    if (!orgData) {
        return { statusCode: 400, body: { success: false, message: 'Unable to find organization data for this attempt' } };
    }

    const finalOrganizationId = organizationId ? Number(organizationId) : orgData.id;
    const createdById = orgData.maintainerId;

    if (!createdById) {
        return { statusCode: 400, body: { success: false, message: 'Organization maintainer not found' } };
    }

    const completionFeedback = generateCompletionFeedback(outcome, callDuration, callSuccessful, terminationReason || endCallReason, transcript);

    const queuePayload = {
        status: 'PENDING',
        organizationId: finalOrganizationId,
        candidateId: Number(candidateId),
        attemptId: Number(attemptId),
        jobId: Number(jobId),
        createdBy: createdById,
        result: { outcome, terminationReason: terminationReason || endCallReason, shouldProcess, failureReason: failureReason || null }
    };

    if (isRedelivery) {
        const existingForAttempt = await prisma.analysisQueue.findFirst({
            where: {
                candidateId: Number(candidateId),
                type: 'SCREENING_ANALYSIS',
                attemptId: Number(attemptId)
            },
            select: { id: true, status: true, result: true }
        });
        if (analysisAlreadyQueued(existingForAttempt)) {
            console.log(`[ELEVENLABS WEBHOOK] Duplicate delivery for ${dedupKey} — already processed, skipping`);
            return { statusCode: 202, body: { success: true, message: 'Already processed', attemptId, candidateId } };
        }
    }

    const [, queueEntry] = await Promise.all([
        prisma.levelAttempt.update({
            where: { id: Number(attemptId) },
            data: {
                status: 'COMPLETED',
                completedAt: new Date(),
                summaryFeedback: completionFeedback,
                rawData: {
                    transcript: JSON.stringify(transcript),
                    transcriptSummary,
                    callSuccessful,
                    feedback: feedback ? JSON.stringify(feedback) : null,
                    callDuration,
                    terminationReason: terminationReason || endCallReason,
                    endCallReason,
                    outcome,
                    rawWebhookData: JSON.stringify(data)
                }
            }
        }),
        upsertOpenAnalysisQueue(prisma, {
            type: 'SCREENING_ANALYSIS',
            candidateId: Number(candidateId),
            data: queuePayload
        })
    ]);

    const { addCandidateScreeningJob } = await import('../../scripts/bullQueueService.js');
    const bullJob = await addCandidateScreeningJob({
        attemptId: Number(attemptId),
        candidateId: Number(candidateId),
        jobId: Number(jobId),
        queueId: queueEntry.id
    }, prisma);

    await prisma.analysisQueue.update({
        where: { id: queueEntry.id },
        data: { bullJobId: bullJob.id }
    });

    return {
        statusCode: 202,
        body: {
            success: true,
            message: 'Attempt updated, analysis queue entry created, and screening job queued for processing.',
            processingId: queueEntry.id,
            status: 'PROCESSING',
            attemptId,
            candidateId,
            outcome,
            terminationReason: terminationReason || endCallReason,
            initialAssessment: { shouldProcess, failureReason: failureReason || null },
            bullJobId: bullJob.id
        }
    };
}

/**
 * @param {object} prisma
 * @param {object} data - parsed ElevenLabs webhook payload
 * @returns {Promise<{statusCode: number, body: object}>}
 */
export async function processElevenLabsWebhookEvent(prisma, data) {
    if (!data || typeof data !== 'object') {
        return { statusCode: 400, body: { success: false, message: 'Invalid webhook payload' } };
    }

    if (data.type === 'call_initiation_failure') {
        return processCallInitiationFailure(prisma, data);
    }

    // Only the transcription event carries a call result. Anything else (post_call_audio, which has
    // conversation_id but no transcript, or future event types) must not be treated as a completed
    // call — it would mark the attempt "no transcript" and dedup away the real transcript webhook.
    if (data.type && data.type !== 'post_call_transcription') {
        return { statusCode: 200, body: { success: true, message: `Ignored ${data.type} event` } };
    }

    // Conversations that fail before starting (e.g. "The AI agent you are trying to reach is not
    // available") arrive without dynamic_variables — recover the attempt via the stored conversation_id.
    const conversationId = data.data?.conversation_id;
    if (!data.event_type && data.data && !data.data.conversation_initiation_client_data?.dynamic_variables?.attemptId && conversationId) {
        const attempt = await prisma.levelAttempt.findFirst({
            where: { metaData: { path: ['conversation_id'], equals: conversationId } },
            include: { stageProgress: { include: { candidateProgress: { include: { jobUser: true } } } } }
        });
        const jobUser = attempt?.stageProgress?.candidateProgress?.jobUser;
        if (!jobUser) {
            console.warn('[ELEVENLABS WEBHOOK] No attempt for conversation_id, ignoring', { conversationId, type: data.type, status: data.data.status });
            return { statusCode: 200, body: { success: true, message: 'No attempt found for conversation_id' } };
        }
        data.data.conversation_initiation_client_data = {
            ...data.data.conversation_initiation_client_data,
            dynamic_variables: {
                ...data.data.conversation_initiation_client_data?.dynamic_variables,
                attemptId: attempt.id,
                candidateId: jobUser.id,
                jobId: jobUser.jobId
            }
        };
        if (data.data.status === 'failed' && !data.data.metadata?.termination_reason) {
            data.data.metadata = { ...data.data.metadata, termination_reason: 'failed' };
        }
    }

    if (!data.event_type && data.data && data.data.conversation_initiation_client_data?.dynamic_variables?.attemptId) {
        return processTranscriptCompletion(prisma, data);
    }

    return { statusCode: 200, body: { success: true, message: `Processed ${data.type} event` } };
}
