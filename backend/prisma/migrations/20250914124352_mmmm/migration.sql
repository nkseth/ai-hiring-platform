-- AlterTable
ALTER TABLE "candidate_interviews" ADD COLUMN     "scheduled_date_time" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
