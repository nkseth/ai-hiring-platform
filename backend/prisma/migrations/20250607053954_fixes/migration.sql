/*
  Warnings:

  - The `status` column on the `analysis_queue` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to alter the column `priority` on the `analysis_queue` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `SmallInt`.
  - You are about to alter the column `bullJobId` on the `analysis_queue` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to drop the column `github` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `linkedin` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `queue_id` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `report_reason` on the `job_users` table. All the data in the column will be lost.
  - You are about to alter the column `firstName` on the `job_users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `lastName` on the `job_users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `email` on the `job_users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `currentCompany` on the `job_users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `currentPosition` on the `job_users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `phone` on the `job_users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `job_fit_score` on the `job_users` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `SmallInt`.
  - You are about to drop the column `salary_max` on the `jobs` table. All the data in the column will be lost.
  - You are about to drop the column `salary_min` on the `jobs` table. All the data in the column will be lost.
  - You are about to alter the column `title` on the `jobs` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `location` on the `jobs` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `type` on the `jobs` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `max_education` on the `jobs` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `job_type` on the `jobs` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `job_category` on the `jobs` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `job_industry` on the `jobs` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `org_id` on the `organizations` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `name` on the `organizations` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `email` on the `organizations` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `domain` on the `organizations` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `unique_id` on the `organizations` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `industry` on the `organizations` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `first_name` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `last_name` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `joid` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `password` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `email` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `phone` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `title` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `avatar` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(500)`.
  - You are about to alter the column `reset_token` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - A unique constraint covering the columns `[email,job_id,organization_id]` on the table `job_users` will be added. If there are existing duplicate values, this will fail.
  - Changed the type of `type` on the `analysis_queue` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Made the column `risk_status` on table `job_users` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `salaryMax` to the `jobs` table without a default value. This is not possible if the table is not empty.
  - Added the required column `salaryMin` to the `jobs` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "currentStage" AS ENUM ('SOURCING', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CandidateSourcingStageStatus" AS ENUM ('PENDING', 'PROCESSING', 'FAILED', 'RETRYING', 'SUCCESS');

-- CreateEnum
CREATE TYPE "JobUserScreeningStageStatus" AS ENUM ('PENDING', 'STARTED', 'SKIPPED', 'PROCESSING', 'RETRYING', 'SUCCESS', 'FAILED');

-- CreateEnum
CREATE TYPE "AnalysisType" AS ENUM ('RESUME_ANALYSIS', 'JOB_ANALYSIS', 'INTERVIEW_ANALYSIS', 'SKILL_ANALYSIS', 'PERSONALITY_ANALYSIS', 'BACKGROUND_CHECK', 'REFERENCE_CHECK', 'DOCUMENT_VERIFICATION', 'VIDEO_ANALYSIS', 'OTHER');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'IMPORT', 'ARCHIVE', 'RESTORE', 'PERMISSION_CHANGE');

-- DropIndex
DROP INDEX "job_users_job_id_idx";

-- DropIndex
DROP INDEX "job_users_organization_id_idx";

-- AlterTable
ALTER TABLE "analysis_queue" ADD COLUMN     "candidateScreeningStateId" INTEGER,
ADD COLUMN     "jobUserSouringStageId" INTEGER,
DROP COLUMN "status",
ADD COLUMN     "status" "AnalysisStatus" NOT NULL DEFAULT 'PENDING',
DROP COLUMN "type",
ADD COLUMN     "type" "AnalysisType" NOT NULL,
ALTER COLUMN "priority" SET DATA TYPE SMALLINT,
ALTER COLUMN "bullJobId" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "startedAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "completedAt" SET DATA TYPE TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "job_users" DROP COLUMN "github",
DROP COLUMN "linkedin",
DROP COLUMN "queue_id",
DROP COLUMN "report_reason",
ADD COLUMN     "current_stage" "currentStage" NOT NULL DEFAULT 'SOURCING',
ADD COLUMN     "current_stage_index" INTEGER,
ADD COLUMN     "current_stage_updated_at" TIMESTAMPTZ,
ADD COLUMN     "deleted_at" TIMESTAMPTZ,
ALTER COLUMN "firstName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "lastName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "currentCompany" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "currentPosition" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "phone" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "stage_status" SET DEFAULT 'PROCESSING',
ALTER COLUMN "risk_status" SET NOT NULL,
ALTER COLUMN "risk_status" SET DEFAULT 'UNKNOWN',
ALTER COLUMN "job_fit_score" SET DATA TYPE SMALLINT;

-- AlterTable
ALTER TABLE "jobs" DROP COLUMN "salary_max",
DROP COLUMN "salary_min",
ADD COLUMN     "deleted_at" TIMESTAMPTZ,
ADD COLUMN     "salaryMax" INTEGER NOT NULL,
ADD COLUMN     "salaryMin" INTEGER NOT NULL,
ALTER COLUMN "title" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "location" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "type" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "max_education" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "stage" SET DEFAULT 'DRAFT',
ALTER COLUMN "total_opening" SET DEFAULT 1,
ALTER COLUMN "job_type" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "job_category" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "job_industry" SET DATA TYPE VARCHAR(100);

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "deleted_at" TIMESTAMPTZ,
ALTER COLUMN "org_id" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "name" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "domain" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "unique_id" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "industry" SET DATA TYPE VARCHAR(100);

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "deleted_at" TIMESTAMPTZ,
ALTER COLUMN "first_name" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "last_name" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "joid" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "password" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "phone" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "claimed" SET DEFAULT false,
ALTER COLUMN "account_status" SET DEFAULT true,
ALTER COLUMN "title" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "avatar" SET DATA TYPE VARCHAR(500),
ALTER COLUMN "email_verified" SET DEFAULT false,
ALTER COLUMN "mobile_verified" SET DEFAULT false,
ALTER COLUMN "reset_token" SET DATA TYPE VARCHAR(255);

-- CreateTable
CREATE TABLE "job_user_souring_stage" (
    "id" SERIAL NOT NULL,
    "job_user_id" INTEGER,
    "stage_start_time" TIMESTAMPTZ,
    "stage_end_time" TIMESTAMPTZ,
    "status" "CandidateSourcingStageStatus" NOT NULL DEFAULT 'PENDING',
    "job_fit_reason" TEXT,
    "job_fit_score" INTEGER,
    "risk_status" "JobUserRiskStatus",
    "failure_reason" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "source_id" TEXT,
    "source_name" TEXT,
    "source_url" TEXT,
    "source_time" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "queue_id" TEXT,

    CONSTRAINT "job_user_souring_stage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_user_souring_stage_data" (
    "id" SERIAL NOT NULL,
    "sourcing_stage_id" INTEGER,
    "job_user_id" INTEGER,
    "data" JSONB NOT NULL,
    "processed_data" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_user_souring_stage_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_user_screening_stage" (
    "id" SERIAL NOT NULL,
    "job_user_id" INTEGER,
    "stage_start_time" TIMESTAMPTZ,
    "state_end_time" TIMESTAMPTZ,
    "status" "JobUserScreeningStageStatus" NOT NULL DEFAULT 'PENDING',
    "job_fit_reason" TEXT,
    "job_fit_score" INTEGER,
    "current_level" INTEGER,
    "current_attempt" INTEGER,
    "failure_reason" TEXT,
    "source_id" TEXT,
    "source_name" TEXT,
    "source_url" TEXT,
    "source_time" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_user_screening_stage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_user_screening_stage_levels" (
    "id" SERIAL NOT NULL,
    "candidate_screening_state_id" SERIAL NOT NULL,
    "level_number" INTEGER NOT NULL,
    "level_data" JSONB,
    "level_processed_data" JSONB,
    "level_status" "JobUserScreeningStageStatus" NOT NULL DEFAULT 'PENDING',
    "level_failure_reason" TEXT,
    "level_start_time" TIMESTAMPTZ,
    "level_end_time" TIMESTAMPTZ,
    "level_queue_id" TEXT,
    "level_source_id" TEXT,
    "level_source_name" TEXT,
    "level_source_url" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_user_screening_stage_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_user_screening_stage_attempts" (
    "id" SERIAL NOT NULL,
    "candidate_screening_state_level_id" INTEGER NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "attempt_data" JSONB NOT NULL,
    "attempt_processed_data" JSONB,
    "attempt_status" "JobUserScreeningStageStatus" NOT NULL DEFAULT 'PENDING',
    "attempt_failure_reason" TEXT,
    "attempt_start_time" TIMESTAMPTZ,
    "attempt_end_time" TIMESTAMPTZ,
    "attempt_queue_id" TEXT,
    "attempt_retry_count" INTEGER NOT NULL DEFAULT 0,
    "attempt_source_id" TEXT,
    "attempt_source_name" TEXT,
    "attempt_source_url" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_user_screening_stage_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "org_hiring_flow" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "flow" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "org_hiring_flow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "organization_id" INTEGER,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "status" TEXT NOT NULL,
    "error_message" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_config" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(100) NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "category" VARCHAR(50) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "system_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_user_souring_stage_job_user_id_key" ON "job_user_souring_stage"("job_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_user_souring_stage_data_sourcing_stage_id_key" ON "job_user_souring_stage_data"("sourcing_stage_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_user_souring_stage_data_job_user_id_key" ON "job_user_souring_stage_data"("job_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_user_screening_stage_job_user_id_key" ON "job_user_screening_stage"("job_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_user_screening_stage_levels_candidate_screening_state_i_key" ON "job_user_screening_stage_levels"("candidate_screening_state_id", "level_number");

-- CreateIndex
CREATE UNIQUE INDEX "job_user_screening_stage_attempts_candidate_screening_state_key" ON "job_user_screening_stage_attempts"("candidate_screening_state_level_id", "attempt_number");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_organization_id_idx" ON "audit_logs"("organization_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "system_config_key_key" ON "system_config"("key");

-- CreateIndex
CREATE INDEX "system_config_category_isActive_idx" ON "system_config"("category", "isActive");

-- CreateIndex
CREATE INDEX "system_config_isPublic_isActive_idx" ON "system_config"("isPublic", "isActive");

-- CreateIndex
CREATE INDEX "system_config_key_isActive_idx" ON "system_config"("key", "isActive");

-- CreateIndex
CREATE INDEX "analysis_queue_status_idx" ON "analysis_queue"("status");

-- CreateIndex
CREATE INDEX "analysis_queue_type_idx" ON "analysis_queue"("type");

-- CreateIndex
CREATE INDEX "analysis_queue_priority_createdAt_idx" ON "analysis_queue"("priority", "createdAt");

-- CreateIndex
CREATE INDEX "analysis_queue_status_priority_createdAt_idx" ON "analysis_queue"("status", "priority", "createdAt");

-- CreateIndex
CREATE INDEX "analysis_queue_candidateId_type_idx" ON "analysis_queue"("candidateId", "type");

-- CreateIndex
CREATE INDEX "analysis_queue_jobId_status_idx" ON "analysis_queue"("jobId", "status");

-- CreateIndex
CREATE INDEX "analysis_queue_startedAt_idx" ON "analysis_queue"("startedAt");

-- CreateIndex
CREATE INDEX "analysis_queue_completedAt_idx" ON "analysis_queue"("completedAt");

-- CreateIndex
CREATE INDEX "job_users_organization_id_job_id_idx" ON "job_users"("organization_id", "job_id");

-- CreateIndex
CREATE INDEX "job_users_job_id_stage_status_idx" ON "job_users"("job_id", "stage_status");

-- CreateIndex
CREATE INDEX "job_users_email_idx" ON "job_users"("email");

-- CreateIndex
CREATE INDEX "job_users_created_at_idx" ON "job_users"("created_at");

-- CreateIndex
CREATE INDEX "job_users_stage_status_idx" ON "job_users"("stage_status");

-- CreateIndex
CREATE INDEX "job_users_risk_status_idx" ON "job_users"("risk_status");

-- CreateIndex
CREATE INDEX "job_users_deleted_at_idx" ON "job_users"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "job_users_email_job_id_organization_id_key" ON "job_users"("email", "job_id", "organization_id");

-- CreateIndex
CREATE INDEX "jobs_organization_stage_idx" ON "jobs"("organization", "stage");

-- CreateIndex
CREATE INDEX "jobs_stage_expiry_date_idx" ON "jobs"("stage", "expiry_date");

-- CreateIndex
CREATE INDEX "jobs_created_by_idx" ON "jobs"("created_by");

-- CreateIndex
CREATE INDEX "jobs_assigned_to_idx" ON "jobs"("assigned_to");

-- CreateIndex
CREATE INDEX "jobs_created_at_idx" ON "jobs"("created_at");

-- CreateIndex
CREATE INDEX "jobs_job_type_job_category_job_industry_idx" ON "jobs"("job_type", "job_category", "job_industry");

-- CreateIndex
CREATE INDEX "jobs_deleted_at_idx" ON "jobs"("deleted_at");

-- CreateIndex
CREATE INDEX "organizations_category_industry_idx" ON "organizations"("category", "industry");

-- CreateIndex
CREATE INDEX "organizations_verified_idx" ON "organizations"("verified");

-- CreateIndex
CREATE INDEX "organizations_name_idx" ON "organizations"("name");

-- CreateIndex
CREATE INDEX "organizations_domain_idx" ON "organizations"("domain");

-- CreateIndex
CREATE INDEX "organizations_created_at_idx" ON "organizations"("created_at");

-- CreateIndex
CREATE INDEX "organizations_deleted_at_idx" ON "organizations"("deleted_at");

-- CreateIndex
CREATE INDEX "organizations_category_idx" ON "organizations"("category");

-- CreateIndex
CREATE INDEX "organizations_industry_idx" ON "organizations"("industry");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_account_status_idx" ON "users"("account_status");

-- CreateIndex
CREATE INDEX "users_email_verified_mobile_verified_idx" ON "users"("email_verified", "mobile_verified");

-- CreateIndex
CREATE INDEX "users_last_login_idx" ON "users"("last_login");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

-- CreateIndex
CREATE INDEX "users_current_organization_id_idx" ON "users"("current_organization_id");

-- CreateIndex
CREATE INDEX "users_deleted_at_idx" ON "users"("deleted_at");

-- CreateIndex
CREATE INDEX "users_reset_token_idx" ON "users"("reset_token");

-- AddForeignKey
ALTER TABLE "job_user_souring_stage" ADD CONSTRAINT "job_user_souring_stage_job_user_id_fkey" FOREIGN KEY ("job_user_id") REFERENCES "job_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_user_souring_stage_data" ADD CONSTRAINT "job_user_souring_stage_data_job_user_id_fkey" FOREIGN KEY ("job_user_id") REFERENCES "job_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_user_souring_stage_data" ADD CONSTRAINT "job_user_souring_stage_data_sourcing_stage_id_fkey" FOREIGN KEY ("sourcing_stage_id") REFERENCES "job_user_souring_stage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_user_screening_stage" ADD CONSTRAINT "job_user_screening_stage_job_user_id_fkey" FOREIGN KEY ("job_user_id") REFERENCES "job_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_user_screening_stage_levels" ADD CONSTRAINT "job_user_screening_stage_levels_candidate_screening_state__fkey" FOREIGN KEY ("candidate_screening_state_id") REFERENCES "job_user_screening_stage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_user_screening_stage_attempts" ADD CONSTRAINT "job_user_screening_stage_attempts_candidate_screening_stat_fkey" FOREIGN KEY ("candidate_screening_state_level_id") REFERENCES "job_user_screening_stage_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_hiring_flow" ADD CONSTRAINT "org_hiring_flow_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_jobUserSouringStageId_fkey" FOREIGN KEY ("jobUserSouringStageId") REFERENCES "job_user_souring_stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_candidateScreeningStateId_fkey" FOREIGN KEY ("candidateScreeningStateId") REFERENCES "job_user_screening_stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_config" ADD CONSTRAINT "system_config_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_config" ADD CONSTRAINT "system_config_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
