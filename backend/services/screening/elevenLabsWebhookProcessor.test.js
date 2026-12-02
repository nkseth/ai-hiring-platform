/**
 * Run: node --test services/screening/elevenLabsWebhookProcessor.test.js
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { processElevenLabsWebhookEvent } from './elevenLabsWebhookProcessor.js';

function p2002Error() {
    const err = new Error('Unique constraint failed on the fields: (`provider`,`dedup_key`)');
    err.code = 'P2002';
    return err;
}

function unreachable(name) {
    return async () => { throw new Error(`${name} should not have been called — dedup should have short-circuited`); };
}

describe('processElevenLabsWebhookEvent', () => {
    test('returns 400 for a non-object payload', async () => {
        const result = await processElevenLabsWebhookEvent({}, null);
        assert.equal(result.statusCode, 400);
    });

    test('unrecognized event types are a no-op success', async () => {
        const result = await processElevenLabsWebhookEvent({}, { type: 'something_else' });
        assert.equal(result.statusCode, 200);
        assert.equal(result.body.success, true);
    });

    test('redelivered call_initiation_failure event is a no-op, never re-updates the attempt', async () => {
        const fakePrisma = {
            levelAttempt: {
                findFirst: async () => ({ id: 7, rawData: {} }),
                update: unreachable('levelAttempt.update')
            },
            webhookEvent: { create: async () => { throw p2002Error(); } }
        };

        const result = await processElevenLabsWebhookEvent(fakePrisma, {
            type: 'call_initiation_failure',
            data: { metadata: { body: { CallSid: 'CA123' } }, failure_reason: 'busy' }
        });

        assert.equal(result.statusCode, 202);
        assert.equal(result.body.message, 'Already processed');
    });

    test('redelivered transcript-completion event is a no-op once analysis is already queued', async () => {
        const fakePrisma = {
            webhookEvent: { create: async () => { throw p2002Error(); } },
            levelAttempt: {
                findUnique: async () => ({
                    id: 1,
                    stageProgress: {
                        candidateProgress: {
                            jobUser: {
                                job: { organization: { id: 4, maintainerId: 8 } }
                            }
                        }
                    }
                }),
                update: unreachable('levelAttempt.update')
            },
            analysisQueue: {
                findFirst: async () => ({ id: 10, status: 'PROCESSING', result: { outcome: 'COMPLETED_WITH_TRANSCRIPT' } }),
                create: unreachable('analysisQueue.create')
            }
        };

        const result = await processElevenLabsWebhookEvent(fakePrisma, {
            data: {
                conversation_initiation_client_data: {
                    dynamic_variables: { attemptId: 1, candidateId: 2, jobId: 3, organizationId: 4 }
                },
                transcript: []
            }
        });

        assert.equal(result.statusCode, 202);
        assert.equal(result.body.message, 'Already processed');
    });

    test('redelivered transcript that never claimed the queue keeps processing', async () => {
        const fakePrisma = {
            webhookEvent: { create: async () => { throw p2002Error(); } },
            analysisQueue: { findFirst: async () => ({ id: 1, status: 'PENDING', result: null }) },
            levelAttempt: { findUnique: async () => null }
        };

        const result = await processElevenLabsWebhookEvent(fakePrisma, {
            data: {
                conversation_initiation_client_data: {
                    dynamic_variables: { attemptId: 1, candidateId: 2, jobId: 3, organizationId: 4 }
                },
                transcript: []
            }
        });

        assert.equal(result.statusCode, 404);
    });

    test('transcript-completion event missing required fields returns 400', async () => {
        const result = await processElevenLabsWebhookEvent({}, {
            data: { conversation_initiation_client_data: { dynamic_variables: { attemptId: 1 } } }
        });
        assert.equal(result.statusCode, 400);
    });

    test('transcript for a CANCELED attempt is ignored and never completes it', async () => {
        const prisma = {
            webhookEvent: { create: async () => ({}) },
            levelAttempt: {
                findUnique: async () => ({ id: 7, status: 'CANCELED' }),
                update: unreachable('levelAttempt.update')
            }
        };
        const result = await processElevenLabsWebhookEvent(prisma, {
            data: { conversation_initiation_client_data: { dynamic_variables: { attemptId: 7, candidateId: 1, jobId: 1 } } }
        });
        assert.equal(result.statusCode, 200);
        assert.match(result.body.message, /cancelled/);
    });
});
