-- CreateEnum
CREATE TYPE "PlanType" AS ENUM ('BASE', 'BOOSTER');

-- CreateEnum
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'YEARLY', 'ONE_TIME');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'CANCELLED', 'EXPIRED', 'SUSPENDED', 'TRIAL');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ServiceNameEnum" ADD VALUE 'SCREENING';
ALTER TYPE "ServiceNameEnum" ADD VALUE 'AI_SCREENING';
ALTER TYPE "ServiceNameEnum" ADD VALUE 'BACKGROUND_CHECK';
ALTER TYPE "ServiceNameEnum" ADD VALUE 'SKILL_ASSESSMENT';
ALTER TYPE "ServiceNameEnum" ADD VALUE 'VIDEO_INTERVIEW';
ALTER TYPE "ServiceNameEnum" ADD VALUE 'DOCUMENT_VERIFICATION';
ALTER TYPE "ServiceNameEnum" ADD VALUE 'REFERENCE_CHECK';

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "currency" VARCHAR(3) DEFAULT 'USD',
ADD COLUMN     "organization_id" INTEGER,
ADD COLUMN     "plan_id" INTEGER;

-- AlterTable
ALTER TABLE "temp_pending_payments" ADD COLUMN     "currency" VARCHAR(3) DEFAULT 'USD',
ADD COLUMN     "organization_id" INTEGER,
ADD COLUMN     "plan_id" INTEGER;

-- CreateTable
CREATE TABLE "billing_plans" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "planType" "PlanType" NOT NULL,
    "billingCycle" "BillingCycle" NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "currency_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "allow_free_trial" BOOLEAN NOT NULL DEFAULT false,
    "free_trial_days" INTEGER,
    "max_organizations" INTEGER,
    "features" JSONB,
    "metadata" JSONB,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "billing_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_plan_services" (
    "id" SERIAL NOT NULL,
    "plan_id" INTEGER NOT NULL,
    "service_name" "ServiceNameEnum" NOT NULL,
    "credits" DECIMAL(65,30) NOT NULL,
    "is_unlimited" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "billing_plan_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_subscriptions" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "plan_id" INTEGER NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_free_trial" BOOLEAN NOT NULL DEFAULT false,
    "trial_start_date" TIMESTAMPTZ,
    "trial_end_date" TIMESTAMPTZ,
    "subscription_start" TIMESTAMPTZ NOT NULL,
    "subscription_end" TIMESTAMPTZ,
    "auto_renew" BOOLEAN NOT NULL DEFAULT true,
    "cancellation_reason" TEXT,
    "cancelled_at" TIMESTAMPTZ,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organization_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_credits" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "subscription_id" INTEGER NOT NULL,
    "service_name" "ServiceNameEnum" NOT NULL,
    "total_credits" DECIMAL(65,30) NOT NULL,
    "used_credits" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "remaining_credits" DECIMAL(65,30) NOT NULL,
    "is_unlimited" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organization_credits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_transactions" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "subscription_id" INTEGER NOT NULL,
    "credit_id" INTEGER NOT NULL,
    "service_name" "ServiceNameEnum" NOT NULL,
    "transaction_type" "TransactionTypeEnum" NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "balance_before" DECIMAL(65,30) NOT NULL,
    "balance_after" DECIMAL(65,30) NOT NULL,
    "description" TEXT,
    "reference_id" TEXT,
    "reference_type" TEXT,
    "processed_by" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_payments" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "subscription_id" INTEGER,
    "plan_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "unique_id" UUID NOT NULL,
    "transaction_id" TEXT,
    "bank_txn_id" TEXT,
    "pg_txn_id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "payment_method" TEXT,
    "payment_status" "PaymentStatusEnum" NOT NULL,
    "payment_gateway" "PaymentGatewayEnum" NOT NULL,
    "gateway_response" JSONB,
    "refund_amount" DECIMAL(10,2),
    "refund_reason" TEXT,
    "billing_address" JSONB,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "billing_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plan_payment_gateways" (
    "id" SERIAL NOT NULL,
    "plan_id" INTEGER NOT NULL,
    "payment_gateway" "PaymentGatewayEnum" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "gateway_config" JSONB,
    "processing_fee" DECIMAL(5,2),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "plan_payment_gateways_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "billing_plans_planType_is_active_idx" ON "billing_plans"("planType", "is_active");

-- CreateIndex
CREATE INDEX "billing_plans_currency_id_idx" ON "billing_plans"("currency_id");

-- CreateIndex
CREATE INDEX "billing_plans_billingCycle_idx" ON "billing_plans"("billingCycle");

-- CreateIndex
CREATE INDEX "billing_plans_created_at_idx" ON "billing_plans"("created_at");

-- CreateIndex
CREATE INDEX "billing_plan_services_plan_id_idx" ON "billing_plan_services"("plan_id");

-- CreateIndex
CREATE INDEX "billing_plan_services_service_name_idx" ON "billing_plan_services"("service_name");

-- CreateIndex
CREATE UNIQUE INDEX "billing_plan_services_plan_id_service_name_key" ON "billing_plan_services"("plan_id", "service_name");

-- CreateIndex
CREATE INDEX "organization_subscriptions_organization_id_status_idx" ON "organization_subscriptions"("organization_id", "status");

-- CreateIndex
CREATE INDEX "organization_subscriptions_plan_id_idx" ON "organization_subscriptions"("plan_id");

-- CreateIndex
CREATE INDEX "organization_subscriptions_subscription_start_subscription__idx" ON "organization_subscriptions"("subscription_start", "subscription_end");

-- CreateIndex
CREATE INDEX "organization_subscriptions_status_idx" ON "organization_subscriptions"("status");

-- CreateIndex
CREATE INDEX "organization_credits_organization_id_service_name_idx" ON "organization_credits"("organization_id", "service_name");

-- CreateIndex
CREATE INDEX "organization_credits_subscription_id_idx" ON "organization_credits"("subscription_id");

-- CreateIndex
CREATE INDEX "organization_credits_expires_at_idx" ON "organization_credits"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "organization_credits_organization_id_subscription_id_servic_key" ON "organization_credits"("organization_id", "subscription_id", "service_name");

-- CreateIndex
CREATE INDEX "credit_transactions_organization_id_service_name_idx" ON "credit_transactions"("organization_id", "service_name");

-- CreateIndex
CREATE INDEX "credit_transactions_subscription_id_idx" ON "credit_transactions"("subscription_id");

-- CreateIndex
CREATE INDEX "credit_transactions_credit_id_idx" ON "credit_transactions"("credit_id");

-- CreateIndex
CREATE INDEX "credit_transactions_created_at_idx" ON "credit_transactions"("created_at");

-- CreateIndex
CREATE INDEX "credit_transactions_reference_id_reference_type_idx" ON "credit_transactions"("reference_id", "reference_type");

-- CreateIndex
CREATE UNIQUE INDEX "billing_payments_unique_id_key" ON "billing_payments"("unique_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_payments_transaction_id_key" ON "billing_payments"("transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_payments_order_id_key" ON "billing_payments"("order_id");

-- CreateIndex
CREATE INDEX "billing_payments_organization_id_idx" ON "billing_payments"("organization_id");

-- CreateIndex
CREATE INDEX "billing_payments_subscription_id_idx" ON "billing_payments"("subscription_id");

-- CreateIndex
CREATE INDEX "billing_payments_plan_id_idx" ON "billing_payments"("plan_id");

-- CreateIndex
CREATE INDEX "billing_payments_payment_status_idx" ON "billing_payments"("payment_status");

-- CreateIndex
CREATE INDEX "billing_payments_created_at_idx" ON "billing_payments"("created_at");

-- CreateIndex
CREATE INDEX "plan_payment_gateways_plan_id_idx" ON "plan_payment_gateways"("plan_id");

-- CreateIndex
CREATE INDEX "plan_payment_gateways_payment_gateway_idx" ON "plan_payment_gateways"("payment_gateway");

-- CreateIndex
CREATE UNIQUE INDEX "plan_payment_gateways_plan_id_payment_gateway_key" ON "plan_payment_gateways"("plan_id", "payment_gateway");

-- AddForeignKey
ALTER TABLE "billing_plans" ADD CONSTRAINT "billing_plans_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currency_rates"("currencyId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_plans" ADD CONSTRAINT "billing_plans_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_plan_services" ADD CONSTRAINT "billing_plan_services_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "billing_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_subscriptions" ADD CONSTRAINT "organization_subscriptions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_subscriptions" ADD CONSTRAINT "organization_subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "billing_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_subscriptions" ADD CONSTRAINT "organization_subscriptions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_credits" ADD CONSTRAINT "organization_credits_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_credits" ADD CONSTRAINT "organization_credits_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "organization_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "organization_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_credit_id_fkey" FOREIGN KEY ("credit_id") REFERENCES "organization_credits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_processed_by_fkey" FOREIGN KEY ("processed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "organization_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "billing_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_payment_gateways" ADD CONSTRAINT "plan_payment_gateways_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "billing_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "billing_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;
