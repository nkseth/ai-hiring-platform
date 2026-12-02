-- CreateEnum
CREATE TYPE "CandidateInterviewStatusEnum" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW');

-- CreateTable
CREATE TABLE "candidate_interviews" (
    "id" SERIAL NOT NULL,
    "candidate_id" INTEGER NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "event_id" VARCHAR(255),
    "created_by" INTEGER NOT NULL,
    "interview_type" TEXT NOT NULL,
    "job_id" INTEGER NOT NULL,
    "status" "CandidateInterviewStatusEnum" NOT NULL DEFAULT 'SCHEDULED',
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "attempt_id" INTEGER,
    "recall_bot_id" TEXT,
    "recall_bot_status" TEXT,
    "recall_bot_scheduled_at" TIMESTAMPTZ,

    CONSTRAINT "candidate_interviews_pkey" PRIMARY KEY ("id")
);
