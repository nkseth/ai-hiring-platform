/**
 * Run: node --test services/utils/stepCheckpoint.test.js
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { runCheckpointedStep, findAttemptIfCompleted } from './stepCheckpoint.js';

function makeFakePrisma({ initialMetaData = null, status = 'IN_PROGRESS' } = {}) {
    let storedMetaData = initialMetaData;
    return {
        levelAttempt: {
            findUnique: async () => ({ metaData: storedMetaData, status }),
            update: async ({ data }) => {
                storedMetaData = data.metaData;
                return { metaData: storedMetaData };
            }
        }
    };
}

describe('runCheckpointedStep', () => {
    test('runs the step and persists its output when no checkpoint exists', async () => {
        const fakePrisma = makeFakePrisma();
        const result = await runCheckpointedStep(fakePrisma, 42, 'AI_ANALYSIS', async () => 'first-run-output');

        assert.equal(result, 'first-run-output');
        const attempt = await fakePrisma.levelAttempt.findUnique({});
        assert.equal(attempt.metaData.stepCheckpoints.AI_ANALYSIS.output, 'first-run-output');
    });

    test('returns the cached output without calling runStep again', async () => {
        const fakePrisma = makeFakePrisma({
            initialMetaData: {
                stepCheckpoints: { AI_ANALYSIS: { output: 'cached-output', completedAt: '2026-01-01T00:00:00.000Z' } }
            }
        });

        let runStepCalls = 0;
        const result = await runCheckpointedStep(fakePrisma, 42, 'AI_ANALYSIS', async () => {
            runStepCalls += 1;
            return 'should-not-be-used';
        });

        assert.equal(result, 'cached-output');
        assert.equal(runStepCalls, 0);
    });

    test('preserves other checkpoints and metaData keys when adding a new one', async () => {
        const fakePrisma = makeFakePrisma({
            initialMetaData: {
                creditTransactionId: 'txn_1',
                stepCheckpoints: { PROCESSING: { output: 'processing-output', completedAt: '2026-01-01T00:00:00.000Z' } }
            }
        });

        await runCheckpointedStep(fakePrisma, 42, 'AI_ANALYSIS', async () => 'ai-output');

        const attempt = await fakePrisma.levelAttempt.findUnique({});
        assert.equal(attempt.metaData.creditTransactionId, 'txn_1');
        assert.equal(attempt.metaData.stepCheckpoints.PROCESSING.output, 'processing-output');
        assert.equal(attempt.metaData.stepCheckpoints.AI_ANALYSIS.output, 'ai-output');
    });

    test('with attemptId=null, calls runStep every time and never touches prisma', async () => {
        let runStepCalls = 0;
        const throwingPrisma = {
            levelAttempt: {
                findUnique: async () => { throw new Error('should not be called'); },
                update: async () => { throw new Error('should not be called'); }
            }
        };

        const result = await runCheckpointedStep(throwingPrisma, null, 'AI_ANALYSIS', async () => {
            runStepCalls += 1;
            return 'no-cache-output';
        });

        assert.equal(result, 'no-cache-output');
        assert.equal(runStepCalls, 1);

        await runCheckpointedStep(throwingPrisma, null, 'AI_ANALYSIS', async () => {
            runStepCalls += 1;
            return 'no-cache-output-2';
        });
        assert.equal(runStepCalls, 2);
    });
});

describe('findAttemptIfCompleted', () => {
    test('returns null when the attempt is not COMPLETED', async () => {
        const fakePrisma = makeFakePrisma({ status: 'IN_PROGRESS' });
        assert.equal(await findAttemptIfCompleted(fakePrisma, 42), null);
    });

    test('returns the attempt when status is COMPLETED', async () => {
        const fakePrisma = makeFakePrisma({ status: 'COMPLETED' });
        const attempt = await findAttemptIfCompleted(fakePrisma, 42);
        assert.equal(attempt.status, 'COMPLETED');
    });

    test('returns null when attemptId is null', async () => {
        const throwingPrisma = { levelAttempt: { findUnique: async () => { throw new Error('should not be called'); } } };
        assert.equal(await findAttemptIfCompleted(throwingPrisma, null), null);
    });
});
