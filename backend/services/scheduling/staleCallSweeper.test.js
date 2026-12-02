/**
 * Run: node --test services/scheduling/staleCallSweeper.test.js
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { failStaleCallAttempts } from './staleCallSweeper.js';

test('marks stale attempts FAILED, guarded by status, and fails their open analysis rows', async () => {
    const updates = [];
    const queueUpdates = [];
    const prisma = {
        levelAttempt: {
            findMany: async () => [{ id: 1, status: 'IN_PROGRESS' }, { id: 2, status: 'SCHEDULED' }],
            updateMany: async (args) => { updates.push(args); return { count: args.where.id === 1 ? 1 : 0 }; }
        },
        analysisQueue: { updateMany: async (args) => { queueUpdates.push(args); return { count: 1 }; } }
    };
    const result = await failStaleCallAttempts(prisma);
    assert.equal(result.swept, 2);
    assert.deepEqual(updates.map((u) => u.where), [{ id: 1, status: 'IN_PROGRESS' }, { id: 2, status: 'SCHEDULED' }]);
    assert.equal(updates[0].data.status, 'FAILED');
    // attempt 2 changed state meanwhile (count 0) → its queue row is left alone
    assert.equal(queueUpdates.length, 1);
    assert.equal(queueUpdates[0].where.attemptId, 1);
});
