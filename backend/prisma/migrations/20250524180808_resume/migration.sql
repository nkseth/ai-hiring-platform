-- CreateEnum
CREATE TYPE "JobFit" AS ENUM ('FIT', 'UNFIT', 'MAYBE');

-- AlterTable
ALTER TABLE "job_users" ADD COLUMN     "job_fit_reason" TEXT,
ADD COLUMN     "job_fit_reason_data" JSONB,
ADD COLUMN     "job_fit_score" INTEGER,
ADD COLUMN     "job_fit_score_data" JSONB,
ADD COLUMN     "job_fit_status" INTEGER,
ADD COLUMN     "job_fit_status_data" JSONB,
ADD COLUMN     "job_fit_status_reason" TEXT,
ADD COLUMN     "job_fit_status_reason_data" JSONB,
ADD COLUMN     "job_fit_status_reason_reason" TEXT,
ADD COLUMN     "job_fitness" "JobFit" DEFAULT 'MAYBE';
