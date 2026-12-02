-- CreateEnum
CREATE TYPE "CURRENCY" AS ENUM ('USD', 'EUR', 'INR', 'GBP', 'AUD', 'CAD', 'CHF', 'CNY', 'JPY', 'SEK', 'NZD', 'HKD', 'SGD', 'MXN', 'ZAR', 'BRL', 'RUB', 'KRW', 'TRY', 'PLN', 'NOK', 'IDR', 'HUF', 'DKK', 'CZK', 'THB', 'PHP', 'VND', 'MYR', 'SAR', 'AED', 'KWD', 'QAR', 'BDT', 'LKR', 'PKR', 'AOA', 'TZS', 'UGX', 'NAD', 'MOP', 'VEF', 'BYN', 'CLP');

-- CreateEnum
CREATE TYPE "OrganizationCategory" AS ENUM ('ENTERPRISE', 'STARTUP', 'GOVERNMENT', 'NONPROFIT', 'EDUCATIONAL', 'OTHER');

-- CreateEnum
CREATE TYPE "BillingAccountType" AS ENUM ('PREPAID', 'POSTPAID');

-- CreateEnum
CREATE TYPE "BillingLimitType" AS ENUM ('HARD', 'SOFT');

-- CreateEnum
CREATE TYPE "ServiceNameEnum" AS ENUM ('RESUME_PARSING', 'JOB_POSTING', 'INTERVIEW_SCHEDULING', 'OFFER_MANAGEMENT', 'AI_MATCHING');

-- CreateEnum
CREATE TYPE "CreditsTypeEnum" AS ENUM ('PURCHASED', 'PROMOTIONAL', 'REFERRAL', 'COMPENSATION');

-- CreateEnum
CREATE TYPE "JoinRequestStatus" AS ENUM ('PENDING', 'JOINED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TransactionTypeEnum" AS ENUM ('CREDIT', 'DEBIT', 'REFUND');

-- CreateEnum
CREATE TYPE "InterviewTypeEnum" AS ENUM ('ONLINE', 'PHONE', 'IN_PERSON');

-- CreateEnum
CREATE TYPE "InterviewPlatformEnum" AS ENUM ('ZOOM', 'TEAMS', 'GOOGLE_MEET', 'SKYPE', 'OTHER');

-- CreateEnum
CREATE TYPE "InterviewStatusEnum" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "InterviewAnalysisStatusEnum" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "InterviewParticipantRoleEnum" AS ENUM ('INTERVIEWER', 'CANDIDATE', 'OBSERVER');

-- CreateEnum
CREATE TYPE "InterviewParticipantStatusEnum" AS ENUM ('INVITED', 'ACCEPTED', 'DECLINED', 'PENDING');

-- CreateEnum
CREATE TYPE "JobOfferStatus" AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "DocumentsStatusTypeEnum" AS ENUM ('PENDING', 'UPLOADED', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "JobUserStageStatus" AS ENUM ('PROCESSING', 'APPLIED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'OFFER_SENT', 'OFFER_ACCEPTED', 'OFFER_DECLINED', 'REJECTED', 'HIRED', 'FAILED');

-- CreateEnum
CREATE TYPE "JobUserRiskStatus" AS ENUM ('UNKNOWN', 'LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('JOB_POSTED', 'CANDIDATE_APPLIED', 'INTERVIEW_SCHEDULED', 'OFFER_SENT', 'OFFER_ACCEPTED', 'PAYMENT_RECEIVED', 'ACCOUNT_CREATED');

-- CreateEnum
CREATE TYPE "PaymentStatusEnum" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentGatewayEnum" AS ENUM ('STRIPE', 'PAYPAL', 'RAZORPAY', 'BANK_TRANSFER');

-- CreateEnum
CREATE TYPE "VerificationTypeEnum" AS ENUM ('EMAIL', 'PHONE', 'PASSWORD_RESET', 'ACCOUNT_ACTIVATION');

-- CreateEnum
CREATE TYPE "StageType" AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AttachmentType" AS ENUM ('RESUME', 'JOB_POSTING', 'INTERVIEW', 'OFFER', 'OTHER', 'ORGANIZATIONVERIFICATION');

-- CreateEnum
CREATE TYPE "AnalysisStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "joid" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "claimed" BOOLEAN NOT NULL,
    "account_status" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "title" TEXT,
    "avatar" TEXT,
    "email_verified" BOOLEAN NOT NULL,
    "mobile_verified" BOOLEAN NOT NULL,
    "reset_token" TEXT,
    "reset_token_expiry" TIMESTAMPTZ,
    "role" TEXT DEFAULT 'user',
    "last_login" TIMESTAMPTZ,
    "current_organization_id" INTEGER DEFAULT 0,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attachment" (
    "id" SERIAL NOT NULL,
    "attachment_path" TEXT NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "attachment_name" TEXT NOT NULL,
    "attachment_size" INTEGER NOT NULL,
    "attachment_type" "AttachmentType" NOT NULL,
    "checksum" BYTEA,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "organizationsId" INTEGER,
    "jobUserId" INTEGER,

    CONSTRAINT "attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" SERIAL NOT NULL,
    "org_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "unique_id" TEXT,
    "category" "OrganizationCategory" NOT NULL,
    "industry" TEXT NOT NULL,
    "maintainer" INTEGER NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_account" (
    "id" SERIAL NOT NULL,
    "org_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'New Account',
    "currency" "CURRENCY" NOT NULL DEFAULT 'USD',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "account_type" "BillingAccountType" NOT NULL,
    "usage_limit" DECIMAL(65,30),
    "limit_type" "BillingLimitType",
    "is_active" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "billing_account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" SERIAL NOT NULL,
    "name" "ServiceNameEnum" NOT NULL,
    "price" DECIMAL(65,30) NOT NULL,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credits" (
    "id" SERIAL NOT NULL,
    "billing_account_id" INTEGER NOT NULL,
    "credit_type" "CreditsTypeEnum" NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "amount_left" DECIMAL(65,30) NOT NULL,
    "description" TEXT,
    "expiry_date" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "credits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coupons" (
    "id" SERIAL NOT NULL,
    "unique_id" TEXT NOT NULL,
    "redeem_limit" INTEGER,
    "amount" DECIMAL(65,30) NOT NULL,
    "created_by" INTEGER NOT NULL,
    "creation_reason" TEXT NOT NULL,
    "description" TEXT,
    "expiry_date" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_transactions" (
    "id" SERIAL NOT NULL,
    "billing_account_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "coupon_id" INTEGER,
    "service_id" INTEGER,
    "transaction_type" "TransactionTypeEnum" NOT NULL,
    "credit_id" INTEGER,
    "amount" DECIMAL(65,30) NOT NULL,
    "ip_address" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "billing_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custom_services_pricing" (
    "id" SERIAL NOT NULL,
    "org_id" INTEGER NOT NULL,
    "service_id" INTEGER NOT NULL,
    "price" DECIMAL(65,30) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "custom_services_pricing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "salary_max" INTEGER NOT NULL,
    "salary_min" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "skills" JSONB NOT NULL,
    "max_education" INTEGER NOT NULL,
    "stage" "StageType" NOT NULL,
    "joining_date" DATE NOT NULL,
    "expiry_date" DATE NOT NULL,
    "organization" INTEGER NOT NULL,
    "close_reason" TEXT,
    "total_opening" INTEGER NOT NULL,
    "total_count" INTEGER NOT NULL DEFAULT 0,
    "total_processed" INTEGER NOT NULL DEFAULT 0,
    "unprocessed" JSONB NOT NULL DEFAULT '[]',
    "aiOrder" JSONB NOT NULL DEFAULT '[]',
    "job_type" TEXT NOT NULL,
    "job_category" TEXT NOT NULL,
    "job_industry" TEXT NOT NULL,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interviews" (
    "id" SERIAL NOT NULL,
    "interview_date" DATE NOT NULL,
    "interview_start_time" TIME NOT NULL,
    "interview_end_time" TIME NOT NULL,
    "interview_duration" INTEGER NOT NULL,
    "interview_type" "InterviewTypeEnum" NOT NULL,
    "interview_link" TEXT,
    "interview_platform" "InterviewPlatformEnum",
    "phone_number" TEXT,
    "office_address" TEXT,
    "google_map_location" TEXT,
    "meeting_bot_id" TEXT,
    "job_id" INTEGER NOT NULL,
    "status" "InterviewStatusEnum" NOT NULL,
    "note" TEXT,
    "interview_analysis_status" "InterviewAnalysisStatusEnum",
    "interview_analysis_failure_data" JSONB,
    "interview_transcription" TEXT,
    "meeting_bot_status" TEXT,
    "interview_title" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "interviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_participants" (
    "id" SERIAL NOT NULL,
    "interview_id" INTEGER NOT NULL,
    "participant_id" INTEGER NOT NULL,
    "participant_role" "InterviewParticipantRoleEnum" NOT NULL,
    "participant_status" "InterviewParticipantStatusEnum" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "interview_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_offers_templates" (
    "id" SERIAL NOT NULL,
    "template" TEXT NOT NULL,
    "other" TEXT,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_offers_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_offers" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "org_id" INTEGER NOT NULL,
    "hiring_manager_id" INTEGER NOT NULL,
    "template_id" INTEGER NOT NULL,
    "template_payload" JSONB NOT NULL,
    "annexure" JSONB NOT NULL,
    "title" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "salary" INTEGER NOT NULL,
    "joining_date" DATE NOT NULL,
    "jobstart_date" DATE,
    "offer_end_date" DATE NOT NULL,
    "job_location" TEXT NOT NULL,
    "offer_status" "JobOfferStatus" NOT NULL,
    "job_id" INTEGER NOT NULL,
    "contianerId" TEXT NOT NULL,
    "offer_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "joboffers_documents" (
    "id" SERIAL NOT NULL,
    "document_name" TEXT NOT NULL,
    "joboffer_id" INTEGER NOT NULL,
    "attachment_id" INTEGER,
    "document_status" "DocumentsStatusTypeEnum" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "joboffers_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "joboffers_signatures" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "joboffers_id" INTEGER NOT NULL,
    "signature" TEXT NOT NULL,
    "font" TEXT NOT NULL,
    "ip_address" TEXT NOT NULL,
    "signature_timestamp" INTEGER NOT NULL,
    "browser_info" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "joboffers_signatures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_tasks" (
    "id" SERIAL NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "progress" INTEGER NOT NULL,
    "credits_lock" DECIMAL(65,30),
    "job_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_users" (
    "id" SERIAL NOT NULL,
    "job_id" INTEGER NOT NULL,
    "name" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT NOT NULL,
    "skills" TEXT,
    "education" TEXT,
    "currentCompany" TEXT,
    "currentPosition" TEXT,
    "experience" INTEGER,
    "expectedSalary" INTEGER,
    "resume" TEXT,
    "linkedin" TEXT,
    "github" TEXT,
    "phone" TEXT,
    "user_id" INTEGER,
    "stage_status" "JobUserStageStatus" NOT NULL,
    "risk_status" "JobUserRiskStatus",
    "report_reason" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "organization_id" INTEGER,
    "queueId" TEXT,

    CONSTRAINT "job_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_events" (
    "id" SERIAL NOT NULL,
    "org_id" INTEGER NOT NULL,
    "event_description" TEXT NOT NULL,
    "event_type" "EventType" NOT NULL,
    "event_seen" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organization_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_members" (
    "id" SERIAL NOT NULL,
    "org_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "permission" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_join_requests" (
    "id" SERIAL NOT NULL,
    "org_id" INTEGER NOT NULL,
    "user_id" INTEGER,
    "email" TEXT NOT NULL,
    "status" "JoinRequestStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "token" TEXT NOT NULL,
    "token_expiry" TIMESTAMPTZ,

    CONSTRAINT "organization_join_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "billing_account_id" INTEGER NOT NULL,
    "unique_id" UUID NOT NULL,
    "transaction_id" INTEGER,
    "bank_txn_id" TEXT,
    "pg_txn_id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "udf1" TEXT,
    "udf2" TEXT,
    "payment_method" TEXT,
    "payment_status" "PaymentStatusEnum" NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "payment_gateway" "PaymentGatewayEnum" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "social" JSONB NOT NULL,
    "experiences" JSONB NOT NULL,
    "education" JSONB NOT NULL,
    "certificates" JSONB NOT NULL,
    "achievements" JSONB NOT NULL,
    "langauges" JSONB NOT NULL,
    "interests" JSONB NOT NULL,
    "hobbies" JSONB NOT NULL,
    "resume" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "description" TEXT NOT NULL,
    "personality_job_fit" JSONB,
    "other_skills" JSONB,
    "skills_relevance" JSONB,
    "job_id" INTEGER,
    "analysis" JSONB NOT NULL,
    "interview_analysis" JSONB,
    "notes" TEXT,
    "viewed_at" TIMESTAMPTZ,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "temp_pending_payments" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "billing_account_id" INTEGER NOT NULL,
    "payment_amount" DECIMAL(65,30) NOT NULL,
    "order_id" TEXT NOT NULL,
    "udf1" TEXT,
    "payment_gateway" "PaymentGatewayEnum" NOT NULL,
    "ip_address" TEXT NOT NULL,
    "check_count" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "temp_pending_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_requests" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "verification_type" "VerificationTypeEnum" NOT NULL,
    "verification_token" UUID NOT NULL,
    "verification_value" TEXT,
    "verification_payload" JSONB,
    "verification_expires_at" TIMESTAMPTZ NOT NULL,
    "create_verification_attempts" INTEGER NOT NULL,
    "invalid_verification_attempts" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "verification_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_queue" (
    "id" SERIAL NOT NULL,
    "status" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "result" JSONB,
    "error" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "bullJobId" TEXT,
    "organizationId" INTEGER NOT NULL,
    "attachmentId" INTEGER,
    "candidateId" INTEGER,
    "jobId" INTEGER,
    "createdBy" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "analysis_queue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_joid_key" ON "users"("joid");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_org_id_key" ON "organizations"("org_id");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_name_key" ON "organizations"("name");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_email_key" ON "organizations"("email");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_domain_key" ON "organizations"("domain");

-- CreateIndex
CREATE UNIQUE INDEX "billing_account_org_id_account_type_currency_key" ON "billing_account"("org_id", "account_type", "currency");

-- CreateIndex
CREATE UNIQUE INDEX "coupons_unique_id_key" ON "coupons"("unique_id");

-- CreateIndex
CREATE UNIQUE INDEX "interviews_meeting_bot_id_key" ON "interviews"("meeting_bot_id");

-- CreateIndex
CREATE UNIQUE INDEX "interviews_interview_date_interview_start_time_interview_en_key" ON "interviews"("interview_date", "interview_start_time", "interview_end_time");

-- CreateIndex
CREATE UNIQUE INDEX "job_offers_offer_id_key" ON "job_offers"("offer_id");

-- CreateIndex
CREATE UNIQUE INDEX "joboffers_signatures_user_id_joboffers_id_key" ON "joboffers_signatures"("user_id", "joboffers_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_members_org_id_user_id_key" ON "organization_members"("org_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_join_requests_token_key" ON "organization_join_requests"("token");

-- CreateIndex
CREATE UNIQUE INDEX "payments_unique_id_key" ON "payments"("unique_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_transaction_id_key" ON "payments"("transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_order_id_key" ON "payments"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_user_id_key" ON "profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "temp_pending_payments_order_id_payment_gateway_key" ON "temp_pending_payments"("order_id", "payment_gateway");

-- CreateIndex
CREATE UNIQUE INDEX "verification_requests_verification_type_user_id_key" ON "verification_requests"("verification_type", "user_id");

-- CreateIndex
CREATE INDEX "analysis_queue_status_idx" ON "analysis_queue"("status");

-- CreateIndex
CREATE INDEX "analysis_queue_type_idx" ON "analysis_queue"("type");

-- CreateIndex
CREATE INDEX "analysis_queue_organizationId_idx" ON "analysis_queue"("organizationId");

-- CreateIndex
CREATE INDEX "analysis_queue_createdAt_idx" ON "analysis_queue"("createdAt");

-- CreateIndex
CREATE INDEX "analysis_queue_bullJobId_idx" ON "analysis_queue"("bullJobId");

-- AddForeignKey
ALTER TABLE "attachment" ADD CONSTRAINT "attachment_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachment" ADD CONSTRAINT "attachment_organizationsId_fkey" FOREIGN KEY ("organizationsId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachment" ADD CONSTRAINT "attachment_jobUserId_fkey" FOREIGN KEY ("jobUserId") REFERENCES "job_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_maintainer_fkey" FOREIGN KEY ("maintainer") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_account" ADD CONSTRAINT "billing_account_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credits" ADD CONSTRAINT "credits_billing_account_id_fkey" FOREIGN KEY ("billing_account_id") REFERENCES "billing_account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coupons" ADD CONSTRAINT "coupons_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_transactions" ADD CONSTRAINT "billing_transactions_billing_account_id_fkey" FOREIGN KEY ("billing_account_id") REFERENCES "billing_account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_transactions" ADD CONSTRAINT "billing_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_transactions" ADD CONSTRAINT "billing_transactions_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_transactions" ADD CONSTRAINT "billing_transactions_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_transactions" ADD CONSTRAINT "billing_transactions_credit_id_fkey" FOREIGN KEY ("credit_id") REFERENCES "credits"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custom_services_pricing" ADD CONSTRAINT "custom_services_pricing_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custom_services_pricing" ADD CONSTRAINT "custom_services_pricing_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_organization_fkey" FOREIGN KEY ("organization") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_participants" ADD CONSTRAINT "interview_participants_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "interviews"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_participants" ADD CONSTRAINT "interview_participants_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_offers_templates" ADD CONSTRAINT "job_offers_templates_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_hiring_manager_id_fkey" FOREIGN KEY ("hiring_manager_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "job_offers_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "joboffers_documents" ADD CONSTRAINT "joboffers_documents_joboffer_id_fkey" FOREIGN KEY ("joboffer_id") REFERENCES "job_offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "joboffers_documents" ADD CONSTRAINT "joboffers_documents_attachment_id_fkey" FOREIGN KEY ("attachment_id") REFERENCES "attachment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "joboffers_signatures" ADD CONSTRAINT "joboffers_signatures_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "joboffers_signatures" ADD CONSTRAINT "joboffers_signatures_joboffers_id_fkey" FOREIGN KEY ("joboffers_id") REFERENCES "job_offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_tasks" ADD CONSTRAINT "job_tasks_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_users" ADD CONSTRAINT "job_users_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_users" ADD CONSTRAINT "job_users_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_users" ADD CONSTRAINT "job_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_events" ADD CONSTRAINT "organization_events_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_join_requests" ADD CONSTRAINT "organization_join_requests_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_join_requests" ADD CONSTRAINT "organization_join_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_billing_account_id_fkey" FOREIGN KEY ("billing_account_id") REFERENCES "billing_account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "billing_transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_resume_fkey" FOREIGN KEY ("resume") REFERENCES "attachment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "temp_pending_payments" ADD CONSTRAINT "temp_pending_payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "temp_pending_payments" ADD CONSTRAINT "temp_pending_payments_billing_account_id_fkey" FOREIGN KEY ("billing_account_id") REFERENCES "billing_account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_attachmentId_fkey" FOREIGN KEY ("attachmentId") REFERENCES "attachment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "job_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
