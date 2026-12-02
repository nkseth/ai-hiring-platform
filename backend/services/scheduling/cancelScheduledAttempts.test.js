/**
 * Run: node --test services/scheduling/cancelScheduledAttempts.test.js
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { cancelScheduledAttemptsForStage } from './cancelScheduledAttempts.js';

function makePrisma(scheduledAttempts) {
  const calls = { attemptStatus: [], reschedulingUpdates: [] };
  return {
    calls,
    levelAttempt: {
      findMany: async () => scheduledAttempts,
      findUnique: async () => ({ metaData: {} }),
      update: async ({ where, data }) => {
        calls.attemptStatus.push({ id: where.id, status: data.status });
        return { id: where.id, ...data };
      },
    },
    analysisQueue: {
      findFirst: async () => null, // no queued BullMQ job in this scenario
    },
    candidateRescheduling: {
      findFirst: async () => null,
      update: async (args) => { calls.reschedulingUpdates.push(args); },
    },
  };
}

describe('cancelScheduledAttemptsForStage', () => {
  test('no-ops when the stage has no SCHEDULED attempts', async () => {
    const prisma = makePrisma([]);
    const result = await cancelScheduledAttemptsForStage(prisma, 42, { reason: 'skip' });
    assert.deepEqual(result, { cancelled: 0 });
    assert.equal(prisma.calls.attemptStatus.length, 0);
  });

  test('cancels every SCHEDULED attempt on the stage', async () => {
    const prisma = makePrisma([{ id: 1 }, { id: 2 }]);
    const result = await cancelScheduledAttemptsForStage(prisma, 42, { reason: 'Stage skipped' });
    assert.equal(result.cancelled, 2);
    assert.deepEqual(
      prisma.calls.attemptStatus.map((c) => `${c.id}:${c.status}`),
      ['1:CANCELED', '2:CANCELED']
    );
  });
});
