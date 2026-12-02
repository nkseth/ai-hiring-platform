-- CreateEnum
CREATE TYPE "JobRequestStatus" AS ENUM ('DRAFT', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'CANCELLED');

-- CreateTable
CREATE TABLE "job_requests" (
    "id" SERIAL NOT NULL,
    "unique_id" VARCHAR(100) NOT NULL,
    "title" VARCHAR(255),
    "description" TEXT,
    "location" VARCHAR(255),
    "salaryMax" INTEGER,
    "salaryMin" INTEGER,
    "job_email" VARCHAR(255),
    "type" VARCHAR(100),
    "skills" JSONB,
    "max_education" VARCHAR(100),
    "joining_date" DATE,
    "expiry_date" DATE,
    "total_opening" INTEGER NOT NULL DEFAULT 1,
    "job_type" VARCHAR(100),
    "job_category" VARCHAR(100),
    "job_industry" VARCHAR(100),
    "job_currency" VARCHAR(100) DEFAULT 'USD',
    "job_language" VARCHAR(100) NOT NULL DEFAULT 'English',
    "critical_instructions" TEXT,
    "org_hiring_flow_id" INTEGER,
    "assessment_id" INTEGER,
    "status" "JobRequestStatus" NOT NULL DEFAULT 'PENDING',
    "request_note" TEXT,
    "reviewed_by" INTEGER,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ,
    "rejection_reason" TEXT,
    "jobSettings" JSONB,
    "organization_id" INTEGER NOT NULL,
    "requested_by" INTEGER NOT NULL,
    "job_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "job_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_requests_unique_id_key" ON "job_requests"("unique_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_requests_job_email_key" ON "job_requests"("job_email");

-- CreateIndex
CREATE UNIQUE INDEX "job_requests_job_id_key" ON "job_requests"("job_id");

-- CreateIndex
CREATE INDEX "job_requests_organization_id_status_idx" ON "job_requests"("organization_id", "status");

-- CreateIndex
CREATE INDEX "job_requests_requested_by_idx" ON "job_requests"("requested_by");

-- CreateIndex
CREATE INDEX "job_requests_reviewed_by_idx" ON "job_requests"("reviewed_by");

-- CreateIndex
CREATE INDEX "job_requests_status_idx" ON "job_requests"("status");

-- CreateIndex
CREATE INDEX "job_requests_created_at_idx" ON "job_requests"("created_at");

-- CreateIndex
CREATE INDEX "job_requests_unique_id_idx" ON "job_requests"("unique_id");

-- CreateIndex
CREATE INDEX "job_requests_job_email_idx" ON "job_requests"("job_email");

-- CreateIndex
CREATE INDEX "job_requests_deleted_at_idx" ON "job_requests"("deleted_at");

-- AddForeignKey
ALTER TABLE "job_requests" ADD CONSTRAINT "job_requests_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_requests" ADD CONSTRAINT "job_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_requests" ADD CONSTRAINT "job_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_requests" ADD CONSTRAINT "job_requests_org_hiring_flow_id_fkey" FOREIGN KEY ("org_hiring_flow_id") REFERENCES "org_hiring_flow"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_requests" ADD CONSTRAINT "job_requests_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
