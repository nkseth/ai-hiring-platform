/**
 * Run: node --test services/interview/recallWebhookProcessor.test.js
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { processRecallWebhookEvent } from './recallWebhookProcessor.js';

function p2002Error() {
    const err = new Error('Unique constraint failed on the fields: (`provider`,`dedup_key`)');
    err.code = 'P2002';
    return err;
}

function unreachable(name) {
    return async () => { throw new Error(`${name} should not have been called — dedup should have short-circuited`); };
}

describe('processRecallWebhookEvent', () => {
    test('missing attemptId returns 200 with a skipped-processing message, no DB calls', async () => {
        const fakePrisma = { webhookEvent: { create: unreachable('webhookEvent.create') } };
        const result = await processRecallWebhookEvent(fakePrisma, { data: {} });
        assert.equal(result.statusCode, 200);
        assert.equal(result.body.transcriptProcessing.success, false);
    });

    test('missing transcriptId stores rawData as a status update but never touches WebhookEvent', async () => {
        let updateCalls = 0;
        const fakePrisma = {
            webhookEvent: { create: unreachable('webhookEvent.create') },
            levelAttempt: { update: async () => { updateCalls += 1; return {}; } }
        };
        const result = await processRecallWebhookEvent(fakePrisma, { data: { bot: { metadata: { attemptId: 1 } } } });
        assert.equal(result.statusCode, 200);
        assert.equal(updateCalls, 1);
    });

    test('redelivered transcript-ready event (matching svix-id) is a no-op, never re-updates rawData or enqueues', async () => {
        const fakePrisma = {
            webhookEvent: { create: async () => { throw p2002Error(); } },
            levelAttempt: { update: unreachable('levelAttempt.update') }
        };

        const body = { data: { bot: { metadata: { attemptId: 1 } }, transcript: { id: 'tx-1' } } };
        const result = await processRecallWebhookEvent(fakePrisma, body, 'msg_abc123');

        assert.equal(result.statusCode, 200);
        assert.equal(result.body.transcriptProcessing.alreadyProcessed, true);
    });

    test('falls back to attemptId:transcriptId as the dedup key when no svix-id is present', async () => {
        let capturedDedupKey = null;
        const fakePrisma = {
            webhookEvent: {
                create: async ({ data }) => { capturedDedupKey = data.dedupKey; throw p2002Error(); }
            },
            levelAttempt: { update: unreachable('levelAttempt.update') }
        };

        const body = { data: { bot: { metadata: { attemptId: 42 } }, transcript: { id: 'tx-99' } } };
        await processRecallWebhookEvent(fakePrisma, body, null);

        assert.equal(capturedDedupKey, '42:tx-99');
    });
});
