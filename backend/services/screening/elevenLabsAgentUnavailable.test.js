/**
 * Run: node --test services/screening/elevenLabsAgentUnavailable.test.js
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processElevenLabsWebhookEvent, isAgentUnavailable } from './elevenLabsWebhookProcessor.js';

test('isAgentUnavailable matches the ElevenLabs message only', () => {
    assert.equal(isAgentUnavailable('This conversation failed with the following reason: The AI agent you are trying to reach is not available.'), true);
    assert.equal(isAgentUnavailable('no_answer'), false);
    assert.equal(isAgentUnavailable(null), false);
});

test('failed conversation without dynamic_variables is resolved by conversation_id and marked FAILED', async () => {
    const attempt = { id: 7, status: 'IN_PROGRESS', rawData: {}, stageProgress: { candidateProgress: { jobUser: { id: 3, jobId: 9 } } } };
    const updates = [];
    let queued = false;
    const prisma = {
        levelAttempt: {
            findFirst: async ({ where }) => (where.metaData.equals === 'conv_1' ? attempt : null),
            // `select` = the UI-notify lookup; return no jobUser so the test never opens Redis.
            findUnique: async (args) => (args.select ? null : attempt),
            update: async (args) => { updates.push(args); return {}; }
        },
        webhookEvent: { create: async () => ({}) },
        analysisQueue: { findFirst: async () => { queued = true; } }
    };

    const res = await processElevenLabsWebhookEvent(prisma, {
        type: 'post_call_transcription',
        data: {
            conversation_id: 'conv_1',
            agent_id: 'agent_x',
            status: 'failed',
            transcript: [],
            metadata: { termination_reason: 'This conversation failed with the following reason: The AI agent you are trying to reach is not available.' }
        }
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.outcome, 'AGENT_UNAVAILABLE');
    assert.equal(updates.length, 1);
    assert.equal(updates[0].where.id, 7);
    assert.equal(updates[0].data.status, 'FAILED');
    assert.equal(queued, false, 'screening analysis must not be queued');
});

test('unknown conversation_id is acknowledged, not retried forever', async () => {
    const prisma = { levelAttempt: { findFirst: async () => null } };
    const res = await processElevenLabsWebhookEvent(prisma, { type: 'post_call_transcription', data: { conversation_id: 'other' } });
    assert.equal(res.statusCode, 200);
});

test('post_call_audio is ignored, never treated as a finished call', async () => {
    let touched = false;
    const prisma = { levelAttempt: { findFirst: async () => { touched = true; } } };
    const res = await processElevenLabsWebhookEvent(prisma, { type: 'post_call_audio', data: { conversation_id: 'conv_1', full_audio: 'AAA' } });
    assert.equal(res.statusCode, 200);
    assert.equal(touched, false);
});

test('call_initiation_failure is matched by conversation_id when CallSid is absent, and unknown ones get 200', async () => {
    const updates = [];
    const prisma = {
        levelAttempt: {
            findFirst: async ({ where }) => (where.OR.some((c) => c.metaData.equals === 'conv_2') ? { id: 5, status: 'IN_PROGRESS', rawData: {} } : null),
            findUnique: async () => null,
            update: async (args) => { updates.push(args); return {}; }
        },
        webhookEvent: { create: async () => ({}) }
    };
    const ok = await processElevenLabsWebhookEvent(prisma, { type: 'call_initiation_failure', data: { conversation_id: 'conv_2', failure_reason: 'busy' } });
    assert.equal(ok.statusCode, 200);
    assert.equal(updates[0].data.status, 'FAILED');

    const unknown = await processElevenLabsWebhookEvent(prisma, { type: 'call_initiation_failure', data: { conversation_id: 'nope', failure_reason: 'busy' } });
    assert.equal(unknown.statusCode, 200);
});
