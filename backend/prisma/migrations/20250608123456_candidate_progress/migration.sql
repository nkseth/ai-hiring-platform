-- CreateEnum
CREATE TYPE "ProgressStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'FAILED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'MISSED', 'CANCELED');

-- CreateEnum
CREATE TYPE "AssessmentStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'CANCELED');

-- CreateEnum
CREATE TYPE "FeedbackVisibility" AS ENUM ('INTERNAL', 'CANDIDATE', 'PUBLIC');

-- CreateTable
CREATE TABLE "candidate_progress" (
    "id" SERIAL NOT NULL,
    "job_user_id" INTEGER NOT NULL,
    "hiring_flow_id" INTEGER NOT NULL,
    "current_stage_id" INTEGER,
    "status" "ProgressStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ,
    "rejection_reason" TEXT,
    "overall_score" DECIMAL(65,30),
    "feedback_visibility" "FeedbackVisibility" NOT NULL DEFAULT 'INTERNAL',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "candidate_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_progress" (
    "id" SERIAL NOT NULL,
    "candidate_progress_id" INTEGER NOT NULL,
    "stage_id" INTEGER NOT NULL,
    "status" "ProgressStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "started_at" TIMESTAMPTZ,
    "completed_at" TIMESTAMPTZ,
    "stage_score" DECIMAL(65,30),
    "feedback_notes" TEXT,
    "feedback_visibility" "FeedbackVisibility" NOT NULL DEFAULT 'INTERNAL',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "stage_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "level_progress" (
    "id" SERIAL NOT NULL,
    "stage_progress_id" INTEGER NOT NULL,
    "level_id" INTEGER NOT NULL,
    "status" "ProgressStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "started_at" TIMESTAMPTZ,
    "completed_at" TIMESTAMPTZ,
    "current_attempt_no" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "best_score" DECIMAL(65,30),
    "best_attempt_id" INTEGER,
    "feedback_notes" TEXT,
    "feedback_visibility" "FeedbackVisibility" NOT NULL DEFAULT 'INTERNAL',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "level_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "level_attempts" (
    "id" SERIAL NOT NULL,
    "level_progress_id" INTEGER NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ,
    "score" DECIMAL(65,30),
    "time_spent_seconds" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "level_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessments" (
    "id" SERIAL NOT NULL,
    "attempt_id" INTEGER NOT NULL,
    "assessment_type" TEXT NOT NULL,
    "status" "AssessmentStatus" NOT NULL DEFAULT 'PENDING',
    "results" JSONB,
    "scoreBreakdown" JSONB,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attempt_feedback" (
    "id" SERIAL NOT NULL,
    "attempt_id" INTEGER NOT NULL,
    "provider_id" INTEGER NOT NULL,
    "provider_name" TEXT NOT NULL,
    "provider_role" TEXT NOT NULL,
    "feedback_type" TEXT NOT NULL,
    "rating" INTEGER,
    "comments" TEXT,
    "strengths" TEXT,
    "weaknesses" TEXT,
    "visibility" "FeedbackVisibility" NOT NULL DEFAULT 'INTERNAL',
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "attempt_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "candidate_progress_job_user_id_key" ON "candidate_progress"("job_user_id");

-- CreateIndex
CREATE INDEX "candidate_progress_job_user_id_idx" ON "candidate_progress"("job_user_id");

-- CreateIndex
CREATE INDEX "candidate_progress_hiring_flow_id_idx" ON "candidate_progress"("hiring_flow_id");

-- CreateIndex
CREATE INDEX "candidate_progress_status_idx" ON "candidate_progress"("status");

-- CreateIndex
CREATE INDEX "candidate_progress_started_at_completed_at_idx" ON "candidate_progress"("started_at", "completed_at");

-- CreateIndex
CREATE UNIQUE INDEX "stage_progress_candidate_progress_id_stage_id_key" ON "stage_progress"("candidate_progress_id", "stage_id");

-- CreateIndex
CREATE INDEX "stage_progress_candidate_progress_id_idx" ON "stage_progress"("candidate_progress_id");

-- CreateIndex
CREATE INDEX "stage_progress_stage_id_idx" ON "stage_progress"("stage_id");

-- CreateIndex
CREATE INDEX "stage_progress_status_idx" ON "stage_progress"("status");

-- CreateIndex
CREATE UNIQUE INDEX "level_progress_stage_progress_id_level_id_key" ON "level_progress"("stage_progress_id", "level_id");

-- CreateIndex
CREATE INDEX "level_progress_stage_progress_id_idx" ON "level_progress"("stage_progress_id");

-- CreateIndex
CREATE INDEX "level_progress_level_id_idx" ON "level_progress"("level_id");

-- CreateIndex
CREATE INDEX "level_progress_status_idx" ON "level_progress"("status");

-- CreateIndex
CREATE UNIQUE INDEX "level_attempts_level_progress_id_attempt_number_key" ON "level_attempts"("level_progress_id", "attempt_number");

-- CreateIndex
CREATE INDEX "level_attempts_level_progress_id_idx" ON "level_attempts"("level_progress_id");

-- CreateIndex
CREATE INDEX "level_attempts_status_idx" ON "level_attempts"("status");

-- CreateIndex
CREATE UNIQUE INDEX "assessments_attempt_id_key" ON "assessments"("attempt_id");

-- CreateIndex
CREATE INDEX "assessments_attempt_id_idx" ON "assessments"("attempt_id");

-- CreateIndex
CREATE INDEX "assessments_status_idx" ON "assessments"("status");

-- CreateIndex
CREATE INDEX "attempt_feedback_attempt_id_idx" ON "attempt_feedback"("attempt_id");

-- CreateIndex
CREATE INDEX "attempt_feedback_provider_id_idx" ON "attempt_feedback"("provider_id");

-- CreateIndex
CREATE INDEX "attempt_feedback_visibility_idx" ON "attempt_feedback"("visibility");

-- AddForeignKey
ALTER TABLE "candidate_progress" ADD CONSTRAINT "candidate_progress_job_user_id_fkey" FOREIGN KEY ("job_user_id") REFERENCES "job_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_progress" ADD CONSTRAINT "candidate_progress_hiring_flow_id_fkey" FOREIGN KEY ("hiring_flow_id") REFERENCES "org_hiring_flow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_progress" ADD CONSTRAINT "candidate_progress_current_stage_id_fkey" FOREIGN KEY ("current_stage_id") REFERENCES "hiring_flow_stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_progress" ADD CONSTRAINT "stage_progress_candidate_progress_id_fkey" FOREIGN KEY ("candidate_progress_id") REFERENCES "candidate_progress"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_progress" ADD CONSTRAINT "stage_progress_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "hiring_flow_stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "level_progress" ADD CONSTRAINT "level_progress_stage_progress_id_fkey" FOREIGN KEY ("stage_progress_id") REFERENCES "stage_progress"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "level_progress" ADD CONSTRAINT "level_progress_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "hiring_flow_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "level_progress" ADD CONSTRAINT "level_progress_best_attempt_id_fkey" FOREIGN KEY ("best_attempt_id") REFERENCES "level_attempts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "level_attempts" ADD CONSTRAINT "level_attempts_level_progress_id_fkey" FOREIGN KEY ("level_progress_id") REFERENCES "level_progress"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "level_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_feedback" ADD CONSTRAINT "attempt_feedback_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "level_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_feedback" ADD CONSTRAINT "attempt_feedback_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
