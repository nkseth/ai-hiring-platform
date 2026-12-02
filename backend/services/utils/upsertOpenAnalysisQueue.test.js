/**
 * Run: node --test services/utils/upsertOpenAnalysisQueue.test.js
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { analysisAlreadyQueued, upsertOpenAnalysisQueue } from './upsertOpenAnalysisQueue.js';

function p2002Error() {
    const err = new Error('Unique constraint failed on the fields: (`"candidateId"`, `type`)');
    err.code = 'P2002';
    return err;
}

describe('upsertOpenAnalysisQueue', () => {
    test('updates an existing open row instead of creating', async () => {
        const calls = [];
        const fakePrisma = {
            analysisQueue: {
                findFirst: async () => ({ id: 9 }),
                update: async (args) => {
                    calls.push(args);
                    return { id: 9, ...args.data };
                },
                create: async () => {
                    throw new Error('create should not run when an open row exists');
                }
            }
        };

        const row = await upsertOpenAnalysisQueue(fakePrisma, {
            type: 'SCREENING_ANALYSIS',
            candidateId: 1159,
            data: { status: 'PENDING', candidateId: 1159 }
        });

        assert.equal(row.id, 9);
        assert.equal(calls[0].where.id, 9);
    });

    test('reuses the open row when create hits the partial unique index', async () => {
        let findCount = 0;
        const fakePrisma = {
            analysisQueue: {
                findFirst: async () => {
                    findCount += 1;
                    return findCount === 1 ? null : { id: 12 };
                },
                create: async () => {
                    throw p2002Error();
                },
                update: async (args) => ({ id: args.where.id, reused: true })
            }
        };

        const row = await upsertOpenAnalysisQueue(fakePrisma, {
            type: 'SCREENING_ANALYSIS',
            candidateId: 1159,
            data: { status: 'PENDING', candidateId: 1159 }
        });

        assert.equal(row.id, 12);
        assert.equal(row.reused, true);
    });
});

describe('analysisAlreadyQueued', () => {
    test('is false for a call-init PENDING row with no webhook result yet', () => {
        assert.equal(analysisAlreadyQueued({ id: 1, status: 'PENDING', result: null }), false);
    });

    test('is true once the webhook has written an outcome or analysis is running', () => {
        assert.equal(analysisAlreadyQueued({ status: 'PENDING', result: { outcome: 'COMPLETED_WITH_TRANSCRIPT' } }), true);
        assert.equal(analysisAlreadyQueued({ status: 'PROCESSING', result: null }), true);
        assert.equal(analysisAlreadyQueued({ status: 'COMPLETED', result: null }), true);
    });
});
