/**
 * Business logic for the Codex assessment-completion webhook, extracted out of
 * routers/candidates/assesmentRouter.js so it can be called from the
 * direct Fastify route.
 *
 * Idempotent: a redelivered event for the same (attemptId, event_type) is a
 * no-op once analysis is queued, detected via a WebhookEvent unique-constraint
 * violation (same pattern already used for duplicate email/phone in
 * routers/auth/routes.js). If the first attempt wrote WebhookEvent and then
 * failed to claim the AnalysisQueue slot, the redelivery continues processing.
 */
import { analysisAlreadyQueued, upsertOpenAnalysisQueue } from '../utils/upsertOpenAnalysisQueue.js';

/**
 * @param {object} prisma
 * @param {object} body - raw Codex webhook payload
 * @returns {Promise<{statusCode: number, body: object}>}
 */
export async function processCodexWebhookEvent(prisma, body) {
    if (body.event_type === 'ASSESSMENT_EXPIRED') {
        console.log(`Assessment ${body.assessment_id} expired at ${body.expired_at}. All candidates submitted: ${body.all_candidates_submitted}`);
        return { statusCode: 200, body: { success: true, message: 'Assessment expiration event processed' } };
    }

    if (body.event_type !== 'CANDIDATE_SUBMITTED') {
        console.warn(`Unknown Codex event type: ${body.event_type}`);
        return { statusCode: 200, body: { success: true, message: `Processed unknown event type: ${body.event_type}` } };
    }

    console.log(`Candidate ${body.candidate_id} submitted assessment ${body.assessment_id} at ${body.submitted_at}`);

    let parsedMetadata = {};
    try {
        if (body.metadata) {
            parsedMetadata = typeof body.metadata === 'string' ? JSON.parse(body.metadata) : body.metadata;
        }
    } catch (parseErr) {
        console.warn('Failed to parse Codex webhook metadata', parseErr);
        parsedMetadata = {};
    }

    const attemptId = parsedMetadata.attemptId;
    const organizationId = parsedMetadata.organizationId;
    const jobId = parsedMetadata.jobId;
    const candidateId = parsedMetadata.candidateId;

    if (!attemptId || !candidateId || !jobId) {
        return {
            statusCode: 400,
            body: { success: false, message: 'Missing required fields in webhook payload (attemptId, candidateId, jobId)' }
        };
    }

    const dedupKey = `${attemptId}:${body.event_type}`;
    let isRedelivery = false;
    try {
        await prisma.webhookEvent.create({
            data: { provider: 'CODEX', dedupKey, payload: body }
        });
    } catch (err) {
        if (err.code !== 'P2002') throw err;
        isRedelivery = true;
        console.log(`[CODEX WEBHOOK] Duplicate delivery for ${dedupKey} — checking whether analysis was queued`);
    }

    try {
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
            return { statusCode: 404, body: { success: false, message: 'Attempt not found' } };
        }

        const orgData = existingAttempt.stageProgress?.candidateProgress?.jobUser?.job?.organization;
        if (!orgData) {
            return { statusCode: 400, body: { success: false, message: 'Could not find organization data for this attempt' } };
        }

        const finalOrganizationId = organizationId ? Number(organizationId) : orgData.id;
        const createdById = 1; // System user ID for webhook processing

        const completionFeedback = `Assessment submitted at ${new Date().toLocaleString()} - Assessment ID: ${body.assessment_id}, Candidate ID: ${body.candidate_id}`;

        if (isRedelivery) {
            const existingForAttempt = await prisma.analysisQueue.findFirst({
                where: {
                    candidateId: Number(candidateId),
                    type: 'ASSESSMENT_ANALYSIS',
                    attemptId: Number(attemptId)
                },
                select: { id: true, status: true, result: true }
            });
            if (analysisAlreadyQueued(existingForAttempt)) {
                console.log(`[CODEX WEBHOOK] Duplicate delivery for ${dedupKey} — already processed, skipping`);
                return { statusCode: 202, body: { success: true, message: 'Already processed', attemptId, candidateId } };
            }
        }

        const [, queueEntry] = await Promise.all([
            prisma.levelAttempt.update({
                where: { id: Number(attemptId) },
                data: {
                    summaryFeedback: completionFeedback,
                    rawData: {
                        assessmentId: body.assessment_id,
                        organizationId: body.organization_id,
                        candidateId: body.candidate_id,
                        submittedAt: body.submitted_at,
                        eventType: body.event_type,
                        metadata: parsedMetadata,
                        codexAssessmentId: body.assessment_id,
                        codexCandidateId: body.candidate_id,
                        codexOrganizationId: body.organization_id,
                        rawWebhookData: JSON.stringify(body)
                    }
                }
            }),
            upsertOpenAnalysisQueue(prisma, {
                type: 'ASSESSMENT_ANALYSIS',
                candidateId: Number(candidateId),
                data: {
                    status: 'PENDING',
                    organizationId: finalOrganizationId,
                    candidateId: Number(candidateId),
                    jobId: Number(jobId),
                    attemptId: Number(attemptId),
                    createdBy: createdById
                }
            })
        ]);

        const { addAssessmentCompletionJob } = await import('../../scripts/bullQueueService.js');
        const bullJob = await addAssessmentCompletionJob({
            attemptId: Number(attemptId),
            candidateId: Number(candidateId),
            jobId: Number(jobId),
            organizationId: finalOrganizationId,
            queueId: queueEntry.id,
            codexAssessmentId: body.assessment_id,
            codexCandidateId: body.candidate_id,
            codexOrganizationId: body.organization_id
        }, prisma);

        await prisma.analysisQueue.update({
            where: { id: queueEntry.id },
            data: { bullJobId: bullJob.id }
        });

        return {
            statusCode: 202,
            body: {
                success: true,
                message: 'Assessment webhook processed, analysis queue entry created, and processing job queued.',
                processingId: queueEntry.id,
                status: 'PROCESSING',
                attemptId,
                candidateId
            }
        };
    } catch (apiError) {
        console.error('Error processing Codex assessment submission:', apiError);
        return { statusCode: 500, body: { success: false, message: 'Error processing assessment webhook', error: apiError.message } };
    }
}
