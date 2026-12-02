-- CreateEnum
CREATE TYPE "BulkActionType" AS ENUM ('ADVANCE_STAGE', 'SEND_NOTIFICATION', 'SCHEDULE_SCREENING_CALL', 'SCHEDULE_INTERVIEW', 'ADD_TO_ASSESSMENT', 'EXPORT_DATA', 'ARCHIVE_CANDIDATES');

-- CreateEnum
CREATE TYPE "BulkActionStatus" AS ENUM ('PENDING', 'QUEUED', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "bulk_actions" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "action_type" "BulkActionType" NOT NULL,
    "status" "BulkActionStatus" NOT NULL DEFAULT 'PENDING',
    "candidate_ids" INTEGER[],
    "filter_criteria" JSONB,
    "action_config" JSONB NOT NULL,
    "total_count" INTEGER NOT NULL DEFAULT 0,
    "processed_count" INTEGER NOT NULL DEFAULT 0,
    "success_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "bull_job_id" VARCHAR(255),
    "started_at" TIMESTAMPTZ,
    "completed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "job_id" INTEGER NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "created_by" INTEGER NOT NULL,
    "errors" JSONB,

    CONSTRAINT "bulk_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bulk_actions_organization_id_idx" ON "bulk_actions"("organization_id");

-- CreateIndex
CREATE INDEX "bulk_actions_job_id_idx" ON "bulk_actions"("job_id");

-- CreateIndex
CREATE INDEX "bulk_actions_status_idx" ON "bulk_actions"("status");

-- CreateIndex
CREATE INDEX "bulk_actions_created_by_idx" ON "bulk_actions"("created_by");

-- CreateIndex
CREATE INDEX "bulk_actions_action_type_idx" ON "bulk_actions"("action_type");

-- CreateIndex
CREATE INDEX "bulk_actions_created_at_idx" ON "bulk_actions"("created_at");

-- AddForeignKey
ALTER TABLE "bulk_actions" ADD CONSTRAINT "bulk_actions_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bulk_actions" ADD CONSTRAINT "bulk_actions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bulk_actions" ADD CONSTRAINT "bulk_actions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
