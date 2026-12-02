/*
  Warnings:

  - You are about to drop the `job_requests` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "job_requests" DROP CONSTRAINT "job_requests_job_id_fkey";

-- DropForeignKey
ALTER TABLE "job_requests" DROP CONSTRAINT "job_requests_org_hiring_flow_id_fkey";

-- DropForeignKey
ALTER TABLE "job_requests" DROP CONSTRAINT "job_requests_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "job_requests" DROP CONSTRAINT "job_requests_requested_by_fkey";

-- DropForeignKey
ALTER TABLE "job_requests" DROP CONSTRAINT "job_requests_reviewed_by_fkey";

-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "is_job_request" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rejection_reason" TEXT,
ADD COLUMN     "request_note" TEXT,
ADD COLUMN     "request_status" "JobRequestStatus",
ADD COLUMN     "requested_by" INTEGER,
ADD COLUMN     "review_note" TEXT,
ADD COLUMN     "reviewed_at" TIMESTAMPTZ,
ADD COLUMN     "reviewed_by" INTEGER;

-- DropTable
DROP TABLE "job_requests";

-- CreateIndex
CREATE INDEX "jobs_is_job_request_request_status_idx" ON "jobs"("is_job_request", "request_status");

-- CreateIndex
CREATE INDEX "jobs_requested_by_idx" ON "jobs"("requested_by");

-- CreateIndex
CREATE INDEX "jobs_reviewed_by_idx" ON "jobs"("reviewed_by");

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
