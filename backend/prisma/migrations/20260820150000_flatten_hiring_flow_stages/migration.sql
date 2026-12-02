-- Flatten hiring flow: stages carry options; attempts hang on stage_progress.
-- Applied against local hireflow_flat clone (not production).

-- 1. Stage options (copied from the single level under each stage)
ALTER TABLE "hiring_flow_stages"
  ADD COLUMN IF NOT EXISTS "sourcing_stage_option" "screeningStageOption" DEFAULT 'MANUAL',
  ADD COLUMN IF NOT EXISTS "interview_stage_option" "interViewStageOption" DEFAULT 'NONTECHNICAL',
  ADD COLUMN IF NOT EXISTS "assessment_stage_option" "assessmentStageOption" DEFAULT 'TECHNICAL';

UPDATE "hiring_flow_stages" s
SET
  "sourcing_stage_option" = COALESCE(l."sourcing_stage_option", 'MANUAL'::"screeningStageOption"),
  "interview_stage_option" = COALESCE(l."interview_stage_option", 'NONTECHNICAL'::"interViewStageOption"),
  "assessment_stage_option" = COALESCE(l."assessment_stage_option", 'TECHNICAL'::"assessmentStageOption")
FROM (
  SELECT DISTINCT ON ("hiring_flow_stages_id")
    "hiring_flow_stages_id",
    "sourcing_stage_option",
    "interview_stage_option",
    "assessment_stage_option"
  FROM "hiring_flow_levels"
  ORDER BY "hiring_flow_stages_id", "level_order" ASC
) l
WHERE s.id = l."hiring_flow_stages_id";

-- 2. Point attempts at stage_progress
ALTER TABLE "level_attempts"
  ADD COLUMN IF NOT EXISTS "stage_progress_id" INTEGER;

UPDATE "level_attempts" la
SET "stage_progress_id" = lp."stage_progress_id"
FROM "level_progress" lp
WHERE la."level_progress_id" = lp.id
  AND la."stage_progress_id" IS NULL;

-- Orphan safety: drop attempts that cannot be mapped
DELETE FROM "level_attempts" WHERE "stage_progress_id" IS NULL;

ALTER TABLE "level_attempts"
  ALTER COLUMN "stage_progress_id" SET NOT NULL;

-- 3. Stage score = latest completed attempt score on that stage
UPDATE "stage_progress" sp
SET "stage_score" = sub."attempt_score"
FROM (
  SELECT DISTINCT ON (la."stage_progress_id")
    la."stage_progress_id",
    la."attemptScore" AS attempt_score
  FROM "level_attempts" la
  WHERE la.status = 'COMPLETED'
    AND la."attemptScore" IS NOT NULL
  ORDER BY la."stage_progress_id", la."completed_at" DESC NULLS LAST, la.id DESC
) sub
WHERE sp.id = sub."stage_progress_id";

-- 4. Deduplicate open attempts before unique index (keep newest)
WITH ranked AS (
  SELECT id,
    ROW_NUMBER() OVER (
      PARTITION BY "stage_progress_id"
      ORDER BY "started_at" DESC NULLS LAST, id DESC
    ) AS rn
  FROM "level_attempts"
  WHERE status = 'IN_PROGRESS'
)
UPDATE "level_attempts" la
SET status = 'CANCELED',
    "completed_at" = COALESCE(la."completed_at", NOW()),
    "summary_feedback" = COALESCE(la."summary_feedback", 'Canceled: duplicate open attempt during flatten')
FROM ranked r
WHERE la.id = r.id AND r.rn > 1;

-- 5. Drop level FKs and columns, rewire attempt FK
ALTER TABLE "level_attempts" DROP CONSTRAINT IF EXISTS "level_attempts_level_progress_id_fkey";
ALTER TABLE "analysis_queue" DROP CONSTRAINT IF EXISTS "analysis_queue_attemptId_fkey";

DROP INDEX IF EXISTS "level_attempts_level_progress_id_idx";
DROP INDEX IF EXISTS "idx_level_attempts_progress";
DROP INDEX IF EXISTS "idx_level_attempts_in_progress";

ALTER TABLE "level_attempts" DROP COLUMN IF EXISTS "level_progress_id";

ALTER TABLE "level_attempts"
  ADD CONSTRAINT "level_attempts_stage_progress_id_fkey"
  FOREIGN KEY ("stage_progress_id") REFERENCES "stage_progress"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "level_attempts_stage_progress_id_idx"
  ON "level_attempts"("stage_progress_id");

CREATE INDEX IF NOT EXISTS "level_attempts_stage_progress_id_status_started_at_idx"
  ON "level_attempts"("stage_progress_id", status, "started_at");

CREATE UNIQUE INDEX IF NOT EXISTS "one_open_stage_attempt"
  ON "level_attempts"("stage_progress_id")
  WHERE status = 'IN_PROGRESS';

ALTER TABLE "analysis_queue"
  ADD CONSTRAINT "analysis_queue_attemptId_fkey"
  FOREIGN KEY ("attemptId") REFERENCES "level_attempts"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- 6. Drop level progress + levels
ALTER TABLE "level_progress" DROP CONSTRAINT IF EXISTS "level_progress_stage_progress_id_fkey";
ALTER TABLE "level_progress" DROP CONSTRAINT IF EXISTS "level_progress_level_id_fkey";
DROP TABLE IF EXISTS "level_progress";
DROP TABLE IF EXISTS "hiring_flow_levels";

-- 7. JobSettings: per-stage config (stage_id) while keeping settingType for lookups
ALTER TABLE "job_settings"
  ADD COLUMN IF NOT EXISTS "stage_id" INTEGER;

UPDATE "job_settings" js
SET "stage_id" = sub.id
FROM (
  SELECT DISTINCT ON (j.id, s."stage_type")
    j.id AS job_id,
    s."stage_type",
    s.id
  FROM "jobs" j
  JOIN "hiring_flow_stages" s ON s."org_hiring_flow_id" = j."org_hiring_flow_id"
  ORDER BY j.id, s."stage_type", s."stage_order" ASC
) sub
WHERE js."jobId" = sub.job_id
  AND js."job_setting_type" = sub."stage_type"
  AND js."stage_id" IS NULL;

ALTER TABLE "job_settings" DROP CONSTRAINT IF EXISTS "job_settings_jobId_job_setting_type_key";
DROP INDEX IF EXISTS "job_settings_jobId_job_setting_type_key";

CREATE UNIQUE INDEX IF NOT EXISTS "job_settings_jobId_stage_id_key"
  ON "job_settings"("jobId", "stage_id")
  WHERE "stage_id" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "job_settings_jobId_setting_type_null_stage_key"
  ON "job_settings"("jobId", "job_setting_type")
  WHERE "stage_id" IS NULL;

ALTER TABLE "job_settings" DROP CONSTRAINT IF EXISTS "job_settings_stage_id_fkey";
ALTER TABLE "job_settings"
  ADD CONSTRAINT "job_settings_stage_id_fkey"
  FOREIGN KEY ("stage_id") REFERENCES "hiring_flow_stages"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- 8. One open analysis job per candidate + type (dedupe first)
WITH ranked AS (
  SELECT id,
    ROW_NUMBER() OVER (
      PARTITION BY "candidateId", type
      ORDER BY "createdAt" DESC NULLS LAST, id DESC
    ) AS rn
  FROM "analysis_queue"
  WHERE status IN ('PENDING', 'PROCESSING')
    AND "candidateId" IS NOT NULL
)
UPDATE "analysis_queue" aq
SET status = 'DUPLICATE',
    error = COALESCE(aq.error, 'Marked duplicate during flatten migration'),
    "completedAt" = COALESCE(aq."completedAt", NOW())
FROM ranked r
WHERE aq.id = r.id AND r.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS "one_open_analysis_per_candidate_type"
  ON "analysis_queue"("candidateId", type)
  WHERE status IN ('PENDING', 'PROCESSING') AND "candidateId" IS NOT NULL;
