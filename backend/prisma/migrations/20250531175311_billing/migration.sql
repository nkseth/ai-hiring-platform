/*
  Warnings:

  - You are about to drop the column `currency` on the `billing_account` table. All the data in the column will be lost.
  - You are about to drop the column `coupon_id` on the `billing_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `service_id` on the `billing_transactions` table. All the data in the column will be lost.
  - The primary key for the `currency_rates` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `credits` on the `currency_rates` table. All the data in the column will be lost.
  - You are about to drop the column `currenyId` on the `currency_rates` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_reason` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_reason_data` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_score` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_score_data` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_status` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_status_data` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_status_reason` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_status_reason_data` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_status_reason_reason` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `job_fitness` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `queueId` on the `job_users` table. All the data in the column will be lost.
  - You are about to drop the column `payment_gateway` on the `payments` table. All the data in the column will be lost.
  - You are about to drop the `custom_services_pricing` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `services` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[org_id,account_type,currency_id]` on the table `billing_account` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[defaultRate]` on the table `currency_rates` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `currency_id` to the `billing_account` table without a default value. This is not possible if the table is not empty.
  - Added the required column `currency_id` to the `billing_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `defaultRate` to the `currency_rates` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `job_offers_templates` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "analysis_queue" DROP CONSTRAINT "analysis_queue_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "analysis_queue" DROP CONSTRAINT "analysis_queue_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "attachment" DROP CONSTRAINT "attachment_created_by_fkey";

-- DropForeignKey
ALTER TABLE "billing_transactions" DROP CONSTRAINT "billing_transactions_coupon_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_transactions" DROP CONSTRAINT "billing_transactions_service_id_fkey";

-- DropForeignKey
ALTER TABLE "custom_services_pricing" DROP CONSTRAINT "custom_services_pricing_org_id_fkey";

-- DropForeignKey
ALTER TABLE "custom_services_pricing" DROP CONSTRAINT "custom_services_pricing_service_id_fkey";

-- DropForeignKey
ALTER TABLE "job_users" DROP CONSTRAINT "job_users_job_id_fkey";

-- DropForeignKey
ALTER TABLE "organization_members" DROP CONSTRAINT "organization_members_org_id_fkey";

-- DropForeignKey
ALTER TABLE "organization_members" DROP CONSTRAINT "organization_members_user_id_fkey";

-- DropForeignKey
ALTER TABLE "profiles" DROP CONSTRAINT "profiles_user_id_fkey";

-- DropIndex
DROP INDEX "billing_account_org_id_account_type_currency_key";

-- DropIndex
DROP INDEX "currency_rates_credits_key";

-- AlterTable
ALTER TABLE "billing_account" DROP COLUMN "currency",
ADD COLUMN     "credits_balance" DECIMAL(65,30) NOT NULL DEFAULT 0,
ADD COLUMN     "currency_id" INTEGER NOT NULL,
ADD COLUMN     "subscriptionPlan" TEXT,
ADD COLUMN     "subscriptionRenewal" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "billing_transactions" DROP COLUMN "coupon_id",
DROP COLUMN "service_id",
ADD COLUMN     "currency_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "currency_rates" DROP CONSTRAINT "currency_rates_pkey",
DROP COLUMN "credits",
DROP COLUMN "currenyId",
ADD COLUMN     "currencyId" SERIAL NOT NULL,
ADD COLUMN     "defaultRate" DECIMAL(65,30) NOT NULL,
ADD CONSTRAINT "currency_rates_pkey" PRIMARY KEY ("currencyId");

-- AlterTable
ALTER TABLE "job_offers_templates" ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "raw" TEXT;

-- AlterTable
ALTER TABLE "job_users" DROP COLUMN "job_fit_reason",
DROP COLUMN "job_fit_reason_data",
DROP COLUMN "job_fit_score",
DROP COLUMN "job_fit_score_data",
DROP COLUMN "job_fit_status",
DROP COLUMN "job_fit_status_data",
DROP COLUMN "job_fit_status_reason",
DROP COLUMN "job_fit_status_reason_data",
DROP COLUMN "job_fit_status_reason_reason",
DROP COLUMN "job_fitness",
DROP COLUMN "queueId";

-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "assigned_to" INTEGER,
ALTER COLUMN "type" DROP NOT NULL;

-- AlterTable
ALTER TABLE "payments" DROP COLUMN "payment_gateway",
ADD COLUMN     "paymentGatewayId" INTEGER;

-- DropTable
DROP TABLE "custom_services_pricing";

-- DropTable
DROP TABLE "services";

-- CreateTable
CREATE TABLE "payment_gateways" (
    "id" SERIAL NOT NULL,
    "name" "PaymentGatewayEnum" NOT NULL,
    "config" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_gateways_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_account_payment_gateway" (
    "id" SERIAL NOT NULL,
    "billing_account_id" INTEGER NOT NULL,
    "payment_gateway_id" INTEGER NOT NULL,

    CONSTRAINT "billing_account_payment_gateway_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "default_credit_consumption" (
    "id" SERIAL NOT NULL,
    "service_name" "ServiceNameEnum" NOT NULL,
    "credits" DECIMAL(65,30) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "default_credit_consumption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "currencies_conversion_per_organization" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "currency_id" INTEGER NOT NULL,
    "conversion_rate" DECIMAL(65,30) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "currencies_conversion_per_organization_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "billing_account_payment_gateway_billing_account_id_idx" ON "billing_account_payment_gateway"("billing_account_id");

-- CreateIndex
CREATE INDEX "billing_account_payment_gateway_payment_gateway_id_idx" ON "billing_account_payment_gateway"("payment_gateway_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_account_payment_gateway_billing_account_id_payment__key" ON "billing_account_payment_gateway"("billing_account_id", "payment_gateway_id");

-- CreateIndex
CREATE INDEX "currencies_conversion_per_organization_organization_id_idx" ON "currencies_conversion_per_organization"("organization_id");

-- CreateIndex
CREATE INDEX "currencies_conversion_per_organization_currency_id_idx" ON "currencies_conversion_per_organization"("currency_id");

-- CreateIndex
CREATE INDEX "attachment_organization_id_idx" ON "attachment"("organization_id");

-- CreateIndex
CREATE INDEX "attachment_created_by_idx" ON "attachment"("created_by");

-- CreateIndex
CREATE INDEX "attachment_organizationsId_idx" ON "attachment"("organizationsId");

-- CreateIndex
CREATE INDEX "attachment_jobUserId_idx" ON "attachment"("jobUserId");

-- CreateIndex
CREATE UNIQUE INDEX "billing_account_org_id_account_type_currency_id_key" ON "billing_account"("org_id", "account_type", "currency_id");

-- CreateIndex
CREATE UNIQUE INDEX "currency_rates_defaultRate_key" ON "currency_rates"("defaultRate");

-- CreateIndex
CREATE INDEX "job_users_organization_id_idx" ON "job_users"("organization_id");

-- CreateIndex
CREATE INDEX "job_users_job_id_idx" ON "job_users"("job_id");

-- CreateIndex
CREATE INDEX "job_users_user_id_idx" ON "job_users"("user_id");

-- CreateIndex
CREATE INDEX "organization_members_org_id_idx" ON "organization_members"("org_id");

-- CreateIndex
CREATE INDEX "organization_members_user_id_idx" ON "organization_members"("user_id");

-- CreateIndex
CREATE INDEX "organizations_maintainer_idx" ON "organizations"("maintainer");

-- CreateIndex
CREATE INDEX "organizations_created_by_idx" ON "organizations"("created_by");

-- CreateIndex
CREATE INDEX "profiles_user_id_idx" ON "profiles"("user_id");

-- CreateIndex
CREATE INDEX "profiles_resume_idx" ON "profiles"("resume");

-- CreateIndex
CREATE INDEX "profiles_job_id_idx" ON "profiles"("job_id");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_phone_idx" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_joid_idx" ON "users"("joid");

-- AddForeignKey
ALTER TABLE "attachment" ADD CONSTRAINT "attachment_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_account" ADD CONSTRAINT "billing_account_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currency_rates"("currencyId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_users" ADD CONSTRAINT "job_users_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_paymentGatewayId_fkey" FOREIGN KEY ("paymentGatewayId") REFERENCES "payment_gateways"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_account_payment_gateway" ADD CONSTRAINT "billing_account_payment_gateway_billing_account_id_fkey" FOREIGN KEY ("billing_account_id") REFERENCES "billing_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_account_payment_gateway" ADD CONSTRAINT "billing_account_payment_gateway_payment_gateway_id_fkey" FOREIGN KEY ("payment_gateway_id") REFERENCES "payment_gateways"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "currencies_conversion_per_organization" ADD CONSTRAINT "currencies_conversion_per_organization_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "currencies_conversion_per_organization" ADD CONSTRAINT "currencies_conversion_per_organization_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currency_rates"("currencyId") ON DELETE CASCADE ON UPDATE CASCADE;
