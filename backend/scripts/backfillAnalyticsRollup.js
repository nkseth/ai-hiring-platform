/**
 * One-off backfill for analytics_daily_stage_stats.
 * Run once after the add_analytics_daily_rollup migration, before the
 * analytics-rollup worker takes over ongoing recomputation.
 *
 * Usage: node scripts/backfillAnalyticsRollup.js
 */

import prisma from '../lib/prisma.js';
import { computeDailyStageStats, upsertDailyStageStats } from '../services/analytics/dailyRollupService.js';

async function backfill() {
  const earliest = await prisma.levelAttempt.aggregate({ _min: { updatedAt: true } });
  const from = earliest._min.updatedAt
    ? new Date(Date.UTC(earliest._min.updatedAt.getUTCFullYear(), earliest._min.updatedAt.getUTCMonth(), earliest._min.updatedAt.getUTCDate()))
    : new Date();

  const now = new Date();
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));

  console.log(`Backfilling analytics_daily_stage_stats from ${from.toISOString()} to ${to.toISOString()}...`);

  const rows = await computeDailyStageStats(prisma, { from, to });
  const written = await upsertDailyStageStats(prisma, rows);

  console.log(`Done. Wrote ${written} rows.`);
}

backfill()
  .catch((error) => {
    console.error('Backfill failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
