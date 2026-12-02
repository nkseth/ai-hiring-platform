/**
 * Run: node --test services/screening/refundScreeningCreditOnce.test.js
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refundScreeningCreditOnce } from './refundScreeningCredit.js';

test('refunds once per attempt; a second call is a no-op', async () => {
    let metaData = { creditTransactionId: 9 };
    let refunds = 0;
    const prisma = {
        levelAttempt: {
            findUnique: async () => ({ metaData }),
            update: async ({ data }) => { metaData = data.metaData; }
        }
    };
    const refund = async () => { refunds++; };
    const args = { attemptId: 1, organizationId: 2, creditTransactionId: 9, reason: 'Call never connected', jobId: 3 };
    assert.equal(await refundScreeningCreditOnce(prisma, args, refund), true);
    assert.equal(await refundScreeningCreditOnce(prisma, args, refund), false);
    assert.equal(refunds, 1);
    assert.equal(metaData.creditRefunded, true);
    assert.equal(metaData.creditTransactionId, 9);
});

test('nothing to refund without a credit transaction', async () => {
    const prisma = { levelAttempt: { findUnique: async () => { throw new Error('should not query'); } } };
    assert.equal(await refundScreeningCreditOnce(prisma, { attemptId: 1, organizationId: 2, creditTransactionId: null }, async () => {}), false);
});
