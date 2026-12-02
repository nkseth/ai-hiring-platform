-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ProgressStatus" ADD VALUE 'SCHEDULED';
ALTER TYPE "ProgressStatus" ADD VALUE 'RESCHEDULED';

-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "assessment_id" INTEGER;

-- AlterTable
ALTER TABLE "level_attempts" ADD COLUMN     "scheduled_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE "candidate_rescheduling" (
    "id" SERIAL NOT NULL,
    "candidate_id" INTEGER NOT NULL,
    "job_id" INTEGER NOT NULL,
    "original_attempt_id" INTEGER NOT NULL,
    "scheduled_attempt_id" INTEGER,
    "requested_date" TIMESTAMPTZ NOT NULL,
    "reason" TEXT,
    "suggested_time_zone" TEXT,
    "urgency_level" TEXT NOT NULL DEFAULT 'medium',
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "alternative_slots" JSONB,
    "contact_preference" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "candidate_rescheduling_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "candidate_rescheduling_candidate_id_idx" ON "candidate_rescheduling"("candidate_id");

-- CreateIndex
CREATE INDEX "candidate_rescheduling_job_id_idx" ON "candidate_rescheduling"("job_id");

-- CreateIndex
CREATE INDEX "candidate_rescheduling_original_attempt_id_idx" ON "candidate_rescheduling"("original_attempt_id");

-- CreateIndex
CREATE INDEX "candidate_rescheduling_requested_date_idx" ON "candidate_rescheduling"("requested_date");

-- CreateIndex
CREATE INDEX "candidate_rescheduling_status_idx" ON "candidate_rescheduling"("status");

-- CreateIndex
CREATE INDEX "level_attempts_scheduled_at_idx" ON "level_attempts"("scheduled_at");

-- AddForeignKey
ALTER TABLE "candidate_rescheduling" ADD CONSTRAINT "candidate_rescheduling_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "job_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_rescheduling" ADD CONSTRAINT "candidate_rescheduling_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
