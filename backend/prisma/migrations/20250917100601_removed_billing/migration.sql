/*
  Warnings:

  - You are about to drop the `DummyData` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `billing_payments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `billing_plan_services` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `billing_plans` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `credit_transactions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `credits` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `gateway_credit_boosts` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `gateway_credit_transactions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `gateway_subscriptions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `organization_credits` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `organization_subscriptions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `plan_payment_gateways` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[job_email]` on the table `jobs` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "billing_payments" DROP CONSTRAINT "billing_payments_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_payments" DROP CONSTRAINT "billing_payments_plan_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_payments" DROP CONSTRAINT "billing_payments_subscription_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_payments" DROP CONSTRAINT "billing_payments_user_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_plan_services" DROP CONSTRAINT "billing_plan_services_plan_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_plan_services" DROP CONSTRAINT "billing_plan_services_service_name_fkey";

-- DropForeignKey
ALTER TABLE "billing_plans" DROP CONSTRAINT "billing_plans_created_by_fkey";

-- DropForeignKey
ALTER TABLE "billing_plans" DROP CONSTRAINT "billing_plans_currency_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_plans" DROP CONSTRAINT "billing_plans_parent_plan_id_fkey";

-- DropForeignKey
ALTER TABLE "credit_transactions" DROP CONSTRAINT "credit_transactions_credit_id_fkey";

-- DropForeignKey
ALTER TABLE "credit_transactions" DROP CONSTRAINT "credit_transactions_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "credit_transactions" DROP CONSTRAINT "credit_transactions_processed_by_fkey";

-- DropForeignKey
ALTER TABLE "credit_transactions" DROP CONSTRAINT "credit_transactions_service_name_fkey";

-- DropForeignKey
ALTER TABLE "credit_transactions" DROP CONSTRAINT "credit_transactions_subscription_id_fkey";

-- DropForeignKey
ALTER TABLE "gateway_credit_boosts" DROP CONSTRAINT "gateway_credit_boosts_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "gateway_credit_transactions" DROP CONSTRAINT "gateway_credit_transactions_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "gateway_credit_transactions" DROP CONSTRAINT "gateway_credit_transactions_user_id_fkey";

-- DropForeignKey
ALTER TABLE "gateway_subscriptions" DROP CONSTRAINT "gateway_subscriptions_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "organization_credits" DROP CONSTRAINT "organization_credits_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "organization_credits" DROP CONSTRAINT "organization_credits_subscription_id_fkey";

-- DropForeignKey
ALTER TABLE "organization_subscriptions" DROP CONSTRAINT "organization_subscriptions_created_by_fkey";

-- DropForeignKey
ALTER TABLE "organization_subscriptions" DROP CONSTRAINT "organization_subscriptions_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "organization_subscriptions" DROP CONSTRAINT "organization_subscriptions_plan_id_fkey";

-- DropForeignKey
ALTER TABLE "payments" DROP CONSTRAINT "payments_plan_id_fkey";

-- DropForeignKey
ALTER TABLE "plan_payment_gateways" DROP CONSTRAINT "plan_payment_gateways_plan_id_fkey";

-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "job_email" VARCHAR(255);

-- DropTable
DROP TABLE "DummyData";

-- DropTable
DROP TABLE "billing_payments";

-- DropTable
DROP TABLE "billing_plan_services";

-- DropTable
DROP TABLE "billing_plans";

-- DropTable
DROP TABLE "credit_transactions";

-- DropTable
DROP TABLE "credits";

-- DropTable
DROP TABLE "gateway_credit_boosts";

-- DropTable
DROP TABLE "gateway_credit_transactions";

-- DropTable
DROP TABLE "gateway_subscriptions";

-- DropTable
DROP TABLE "organization_credits";

-- DropTable
DROP TABLE "organization_subscriptions";

-- DropTable
DROP TABLE "plan_payment_gateways";

-- CreateIndex
CREATE UNIQUE INDEX "jobs_job_email_key" ON "jobs"("job_email");
