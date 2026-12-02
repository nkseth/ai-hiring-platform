/**
 * Integration tests for the credit consumption/refund logic.
 *
 * Requires a real Postgres reachable via DATABASE_URL, with the schema
 * migrated and one seeded row: organization_credits(organization_id=1,
 * service_type='SCREENING', subscription_credits=1, consumed_credits=0).
 * See scripts/seed-test-data.sql.
 *
 * Run: DATABASE_URL=postgresql://... node --test services/billing/creditManagementService.test.js
 */
import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../../lib/prisma.js';
import CreditManagementService from './creditManagementService.js';
import { deductCreditOncePerJob, isFinalAttempt } from '../utils/creditManager.js';

const ORG_ID = 1;
const SERVICE_TYPE = 'SCREENING';

async function resetCredits(subscriptionCredits = 1) {
  await prisma.organizationCredit.update({
    where: { organizationId_serviceType: { organizationId: ORG_ID, serviceType: SERVICE_TYPE } },
    data: { subscriptionCredits, boosterCredits: 0, consumedCredits: 0 }
  });
  await prisma.creditTransaction.deleteMany({ where: { organizationId: ORG_ID, serviceType: SERVICE_TYPE } });
}

async function getConsumed() {
  const record = await prisma.organizationCredit.findUnique({
    where: { organizationId_serviceType: { organizationId: ORG_ID, serviceType: SERVICE_TYPE } }
  });
  return Number(record.consumedCredits);
}

describe('CreditManagementService.consumeCredits', () => {
  const service = new CreditManagementService(prisma);

  before(async () => {
    await resetCredits(1);
  });

  after(async () => {
    await prisma.$disconnect();
  });

  test('consumes a credit when available', async () => {
    await resetCredits(1);
    const result = await service.consumeCredits(ORG_ID, SERVICE_TYPE, 1, 'test consumption');
    assert.equal(result.success, true);
    assert.equal(await getConsumed(), 1);
  });

  test('rejects when insufficient credits', async () => {
    await resetCredits(0);
    await assert.rejects(
      () => service.consumeCredits(ORG_ID, SERVICE_TYPE, 1, 'test consumption'),
      /Insufficient credits/
    );
  });

  test('race condition: two concurrent requests for the last credit - exactly one succeeds', async () => {
    await resetCredits(1); // only 1 credit available

    const results = await Promise.allSettled([
      service.consumeCredits(ORG_ID, SERVICE_TYPE, 1, 'concurrent A'),
      service.consumeCredits(ORG_ID, SERVICE_TYPE, 1, 'concurrent B')
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    assert.equal(fulfilled.length, 1, 'exactly one concurrent request should succeed');
    assert.equal(rejected.length, 1, 'exactly one concurrent request should fail');
    assert.match(rejected[0].reason.message, /Insufficient credits/);

    // The critical assertion: consumedCredits must be exactly 1, not 2.
    // Before the row-lock fix, both requests could read the same balance
    // and both increment, overdrawing the organization.
    assert.equal(await getConsumed(), 1, 'balance must not be overdrawn');
  });
});

describe('deductCreditOncePerJob / isFinalAttempt (pure logic, fake prisma)', () => {
  function makeFakePrisma({ initialMetaData = null } = {}) {
    let storedMetaData = initialMetaData;
    let deductCalls = 0;
    return {
      levelAttempt: {
        findUnique: async () => ({ metaData: storedMetaData }),
        update: async ({ data }) => {
          storedMetaData = data.metaData;
          return { metaData: storedMetaData };
        }
      },
      organizationCredit: {
        findUnique: async () => ({
          subscriptionCredits: 10, boosterCredits: 0, consumedCredits: 0
        }),
        update: async () => ({
          subscriptionCredits: 10, boosterCredits: 0, consumedCredits: 1
        })
      },
      creditTransaction: {
        create: async () => ({ id: 'txn_fake_123' })
      },
      $transaction: async (fn) => fn({
        $queryRaw: async () => [],
        organizationCredit: {
          findUnique: async () => ({ subscriptionCredits: 10, boosterCredits: 0, consumedCredits: 0 }),
          update: async () => ({ subscriptionCredits: 10, boosterCredits: 0, consumedCredits: 1 })
        },
        creditTransaction: { create: async () => ({ id: 'txn_fake_123' }) }
      }),
      _deductCalls: () => deductCalls
    };
  }

  test('deducts on first attempt (attemptsMade=0) and persists the transaction id', async () => {
    const fakePrisma = makeFakePrisma();
    const job = { attemptsMade: 0, opts: { attempts: 3 } };

    const result = await deductCreditOncePerJob(job, ORG_ID, SERVICE_TYPE, 'job1', 'cand1', 42, fakePrisma);

    assert.equal(result.creditTransactionId, 'txn_fake_123');
  });

  test('skips deduction on retry (attemptsMade>0) and reuses the persisted transaction id', async () => {
    const fakePrisma = makeFakePrisma({ initialMetaData: { creditTransactionId: 'txn_from_first_attempt' } });
    const job = { attemptsMade: 1, opts: { attempts: 3 } };

    const result = await deductCreditOncePerJob(job, ORG_ID, SERVICE_TYPE, 'job1', 'cand1', 42, fakePrisma);

    assert.equal(result.creditTransactionId, 'txn_from_first_attempt');
  });

  test('isFinalAttempt is true only on the last configured attempt', () => {
    assert.equal(isFinalAttempt({ attemptsMade: 0, opts: { attempts: 3 } }), false);
    assert.equal(isFinalAttempt({ attemptsMade: 1, opts: { attempts: 3 } }), false);
    assert.equal(isFinalAttempt({ attemptsMade: 2, opts: { attempts: 3 } }), true);
  });
});
