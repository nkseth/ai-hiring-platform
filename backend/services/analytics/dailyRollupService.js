/**
 * Daily analytics rollup service
 *
 * Precomputes per-day, per-job, per-stage attempt counts from level_attempts into
 * analytics_daily_stage_stats, so /dashboard/overview/daily-metrics reads a small
 * table instead of scanning every attempt ever created. Recompute-and-upsert, not
 * incremental counters, so reruns are idempotent and safe to retry.
 */

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Prisma } = require('../../generated/prisma/index.js');
import { getLogger } from '../logging/logger.js';

const logger = getLogger('analytics', 'dailyRollupService');

/**
 * Aggregate level_attempts into (date, org, job, stageType, status) buckets for [from, to).
 * @param {import('../../generated/prisma/index.js').PrismaClient} prisma
 * @param {{ from: Date, to: Date }} range
 */
export async function computeDailyStageStats(prisma, { from, to }) {
  return prisma.$queryRaw`
    SELECT
      date_trunc('day', la."updated_at")::date AS "date",
      ju."organization_id" AS "organizationId",
      ju."job_id" AS "jobId",
      sp."stage_type" AS "stageType",
      la."status"::text AS "status",
      COUNT(*)::int AS "count"
    FROM level_attempts la
    JOIN stage_progress sp ON sp.id = la."stage_progress_id"
    JOIN candidate_progress cp ON cp.id = sp."candidate_progress_id"
    JOIN job_users ju ON ju.id = cp."job_user_id"
    JOIN jobs j ON j.id = ju."job_id"
    WHERE la."updated_at" >= ${from} AND la."updated_at" < ${to}
      AND ju."deleted_at" IS NULL
      AND ju."risk_status" != 'UNKNOWN'
      AND j."deleted_at" IS NULL
    GROUP BY 1, 2, 3, 4, 5
  `;
}

/**
 * Upsert computed rows into analytics_daily_stage_stats.
 * @param {import('../../generated/prisma/index.js').PrismaClient} prisma
 * @param {Array<{date: Date, organizationId: number, jobId: number, stageType: string, status: string, count: number}>} rows
 */
export async function upsertDailyStageStats(prisma, rows) {
  if (rows.length === 0) return 0;

  const values = Prisma.join(
    rows.map(
      (r) => Prisma.sql`(${r.date}, ${r.organizationId}, ${r.jobId}, ${r.stageType}::"HiringStageType", ${r.status}, ${r.count})`
    )
  );

  await prisma.$executeRaw`
    INSERT INTO analytics_daily_stage_stats (date, organization_id, job_id, stage_type, status, count)
    VALUES ${values}
    ON CONFLICT (date, organization_id, job_id, stage_type, status)
    DO UPDATE SET count = EXCLUDED.count
  `;

  return rows.length;
}

/**
 * Recompute the last `lookbackDays` (plus today) so late-arriving updatedAt changes
 * get picked up without needing incremental counters.
 */
export async function runRollup(prisma, { lookbackDays = 3 } = {}) {
  const now = new Date();
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const from = new Date(to.getTime() - (lookbackDays + 1) * 24 * 60 * 60 * 1000);

  const rows = await computeDailyStageStats(prisma, { from, to });
  const written = await upsertDailyStageStats(prisma, rows);

  logger.info({ from, to, rowsWritten: written }, 'Analytics daily rollup complete');
  return { from, to, rowsWritten: written };
}
