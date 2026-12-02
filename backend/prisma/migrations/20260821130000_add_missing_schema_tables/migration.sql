-- Schema models that existed in Prisma but never had a migration.

-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('STORAGE', 'ANALYTICS', 'COMMUNICATION', 'AI_PROCESSING');

-- CreateEnum
CREATE TYPE "ConsentAction" AS ENUM ('GRANTED', 'REVOKED', 'UPDATED', 'EXPORTED', 'DELETED');

-- AlterTable
ALTER TABLE "bulk_actions" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "email_settings" JSONB;

-- CreateTable
CREATE TABLE "assessment_fairness_audit" (
    "id" SERIAL NOT NULL,
    "job_id" INTEGER NOT NULL,
    "candidate_cohort" TEXT NOT NULL,
    "demographic_group" TEXT NOT NULL,
    "score" DECIMAL(5,2) NOT NULL,
    "score_breakdown" JSONB,
    "assessment_type" TEXT NOT NULL,
    "timestamp" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assessment_fairness_audit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "candidate_consents" (
    "id" SERIAL NOT NULL,
    "candidate_id" INTEGER NOT NULL,
    "consent_type" "ConsentType" NOT NULL,
    "granted" BOOLEAN NOT NULL DEFAULT false,
    "granted_at" TIMESTAMPTZ,
    "revoked_at" TIMESTAMPTZ,
    "version" INTEGER NOT NULL DEFAULT 1,
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(500),
    "legal_basis" TEXT,
    "retention_days" INTEGER,
    "third_party_share" BOOLEAN NOT NULL DEFAULT false,
    "purpose" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "candidate_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_audit_logs" (
    "id" SERIAL NOT NULL,
    "candidate_id" INTEGER NOT NULL,
    "consent_type" "ConsentType" NOT NULL,
    "action" "ConsentAction" NOT NULL,
    "previous_value" JSONB,
    "new_value" JSONB,
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(500),
    "reason" TEXT,
    "performed_by" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_templates" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "subject" VARCHAR(500) NOT NULL,
    "html_content" TEXT NOT NULL,
    "text_content" TEXT,
    "allowed_vars" JSONB,
    "category" VARCHAR(100),
    "email_type" VARCHAR(100),
    "is_global" BOOLEAN NOT NULL DEFAULT false,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "organization_id" INTEGER,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "assessment_fairness_audit_job_id_idx" ON "assessment_fairness_audit"("job_id");
CREATE INDEX "assessment_fairness_audit_demographic_group_idx" ON "assessment_fairness_audit"("demographic_group");
CREATE INDEX "assessment_fairness_audit_timestamp_idx" ON "assessment_fairness_audit"("timestamp");

CREATE INDEX "candidate_consents_candidate_id_idx" ON "candidate_consents"("candidate_id");
CREATE INDEX "candidate_consents_consent_type_idx" ON "candidate_consents"("consent_type");
CREATE INDEX "candidate_consents_granted_idx" ON "candidate_consents"("granted");
CREATE UNIQUE INDEX "candidate_consents_candidate_id_consent_type_key" ON "candidate_consents"("candidate_id", "consent_type");

CREATE INDEX "consent_audit_logs_candidate_id_idx" ON "consent_audit_logs"("candidate_id");
CREATE INDEX "consent_audit_logs_consent_type_idx" ON "consent_audit_logs"("consent_type");
CREATE INDEX "consent_audit_logs_created_at_idx" ON "consent_audit_logs"("created_at");
CREATE INDEX "consent_audit_logs_candidate_id_created_at_idx" ON "consent_audit_logs"("candidate_id", "created_at");

CREATE INDEX "email_templates_organization_id_idx" ON "email_templates"("organization_id");
CREATE INDEX "email_templates_category_idx" ON "email_templates"("category");
CREATE INDEX "email_templates_email_type_idx" ON "email_templates"("email_type");
CREATE INDEX "email_templates_is_global_idx" ON "email_templates"("is_global");
CREATE INDEX "email_templates_is_default_idx" ON "email_templates"("is_default");
CREATE INDEX "email_templates_organization_id_category_is_default_idx" ON "email_templates"("organization_id", "category", "is_default");
CREATE INDEX "email_templates_organization_id_email_type_is_default_idx" ON "email_templates"("organization_id", "email_type", "is_default");

-- AddForeignKey
ALTER TABLE "candidate_consents" ADD CONSTRAINT "candidate_consents_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "job_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
