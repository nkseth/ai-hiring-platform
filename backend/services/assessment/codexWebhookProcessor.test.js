/**
 * Run: node --test services/assessment/codexWebhookProcessor.test.js
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { processCodexWebhookEvent } from './codexWebhookProcessor.js';

function p2002Error() {
    const err = new Error('Unique constraint failed on the fields: (`provider`,`dedup_key`)');
    err.code = 'P2002';
    return err;
}

function unreachable(name) {
    return async () => { throw new Error(`${name} should not have been called — dedup should have short-circuited`); };
}

const BASE_BODY = {
    event_type: 'CANDIDATE_SUBMITTED',
    candidate_id: 55,
    assessment_id: 99,
    organization_id: 3,
    submitted_at: '2026-01-01T00:00:00.000Z',
    metadata: { attemptId: 1, organizationId: 3, jobId: 2, candidateId: 55 }
};

describe('processCodexWebhookEvent', () => {
    test('returns 400 when required metadata fields are missing', async () => {
        const result = await processCodexWebhookEvent({}, { event_type: 'CANDIDATE_SUBMITTED', metadata: {} });
        assert.equal(result.statusCode, 400);
        assert.equal(result.body.success, false);
    });

    test('ASSESSMENT_EXPIRED is a no-op success, no dedup/DB work', async () => {
        const fakePrisma = {
            webhookEvent: { create: unreachable('webhookEvent.create') },
            levelAttempt: { findUnique: unreachable('levelAttempt.findUnique') }
        };
        const result = await processCodexWebhookEvent(fakePrisma, { event_type: 'ASSESSMENT_EXPIRED' });
        assert.equal(result.statusCode, 200);
        assert.equal(result.body.success, true);
    });

    test('a redelivered CANDIDATE_SUBMITTED event is a no-op once analysis is already queued', async () => {
        const fakePrisma = {
            webhookEvent: { create: async () => { throw p2002Error(); } },
            levelAttempt: {
                findUnique: async () => ({
                    id: 1,
                    stageProgress: {
                        candidateProgress: {
                            jobUser: { job: { organization: { id: 3 } } }
                        }
                    }
                }),
                update: unreachable('levelAttempt.update')
            },
            analysisQueue: {
                findFirst: async () => ({ id: 10, status: 'PROCESSING', result: { outcome: 'done' } }),
                create: unreachable('analysisQueue.create')
            }
        };

        const result = await processCodexWebhookEvent(fakePrisma, BASE_BODY);

        assert.equal(result.statusCode, 202);
        assert.equal(result.body.success, true);
        assert.equal(result.body.message, 'Already processed');
    });

    test('a redelivered CANDIDATE_SUBMITTED that never claimed the queue keeps processing', async () => {
        const fakePrisma = {
            webhookEvent: { create: async () => { throw p2002Error(); } },
            analysisQueue: { findFirst: async () => ({ id: 1, status: 'PENDING', result: null }) },
            levelAttempt: { findUnique: async () => null }
        };

        const result = await processCodexWebhookEvent(fakePrisma, BASE_BODY);
        assert.equal(result.statusCode, 404);
    });

    test('a non-P2002 error from webhookEvent.create propagates', async () => {
        const fakePrisma = {
            webhookEvent: { create: async () => { throw new Error('connection lost'); } }
        };
        await assert.rejects(() => processCodexWebhookEvent(fakePrisma, BASE_BODY), /connection lost/);
    });
});
