/*
  Warnings:

  - You are about to drop the column `billing_account_id` on the `credits` table. All the data in the column will be lost.
  - You are about to drop the column `cif_document` on the `organization_verification_requests` table. All the data in the column will be lost.
  - You are about to drop the column `gst_certificate` on the `organization_verification_requests` table. All the data in the column will be lost.
  - You are about to drop the column `other_documents` on the `organization_verification_requests` table. All the data in the column will be lost.
  - You are about to drop the column `pan_card` on the `organization_verification_requests` table. All the data in the column will be lost.
  - You are about to drop the column `billing_account_id` on the `payments` table. All the data in the column will be lost.
  - You are about to drop the column `billing_account_id` on the `temp_pending_payments` table. All the data in the column will be lost.
  - You are about to drop the `billing_account` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `billing_account_payment_gateway` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `billing_transactions` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `required_documents` to the `organization_verification_requests` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AnalysisType" ADD VALUE 'SCREENING_ANALYSIS';
ALTER TYPE "AnalysisType" ADD VALUE 'ASSESSMENT_ANALYSIS';
ALTER TYPE "AnalysisType" ADD VALUE 'OFFER_ANALYSIS';

-- DropForeignKey
ALTER TABLE "billing_account" DROP CONSTRAINT "billing_account_currency_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_account" DROP CONSTRAINT "billing_account_org_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_account_payment_gateway" DROP CONSTRAINT "billing_account_payment_gateway_billing_account_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_account_payment_gateway" DROP CONSTRAINT "billing_account_payment_gateway_payment_gateway_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_transactions" DROP CONSTRAINT "billing_transactions_billing_account_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_transactions" DROP CONSTRAINT "billing_transactions_credit_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_transactions" DROP CONSTRAINT "billing_transactions_user_id_fkey";

-- DropForeignKey
ALTER TABLE "credits" DROP CONSTRAINT "credits_billing_account_id_fkey";

-- DropForeignKey
ALTER TABLE "organization_verification_requests" DROP CONSTRAINT "organization_verification_requests_currency_id_fkey";

-- DropForeignKey
ALTER TABLE "payments" DROP CONSTRAINT "payments_billing_account_id_fkey";

-- DropForeignKey
ALTER TABLE "payments" DROP CONSTRAINT "payments_transaction_id_fkey";

-- DropForeignKey
ALTER TABLE "temp_pending_payments" DROP CONSTRAINT "temp_pending_payments_billing_account_id_fkey";

-- AlterTable
ALTER TABLE "credits" DROP COLUMN "billing_account_id";

-- AlterTable
ALTER TABLE "organization_verification_requests" DROP COLUMN "cif_document",
DROP COLUMN "gst_certificate",
DROP COLUMN "other_documents",
DROP COLUMN "pan_card",
ADD COLUMN     "required_documents" JSONB NOT NULL,
ALTER COLUMN "currency_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "country" VARCHAR(255) NOT NULL DEFAULT '',
ADD COLUMN     "country_code" VARCHAR(5) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "payments" DROP COLUMN "billing_account_id";

-- AlterTable
ALTER TABLE "temp_pending_payments" DROP COLUMN "billing_account_id";

-- DropTable
DROP TABLE "billing_account";

-- DropTable
DROP TABLE "billing_account_payment_gateway";

-- DropTable
DROP TABLE "billing_transactions";

-- DropEnum
DROP TYPE "BillingAccountType";

-- DropEnum
DROP TYPE "BillingLimitType";

-- DropEnum
DROP TYPE "JobUserScreeningStageStatus";

-- CreateTable
CREATE TABLE "country_required_documents" (
    "id" SERIAL NOT NULL,
    "country_code" VARCHAR(5) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "allowed_formats" TEXT[],
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "country_required_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "country_required_documents_country_code_idx" ON "country_required_documents"("country_code");

-- CreateIndex
CREATE INDEX "country_required_documents_is_active_idx" ON "country_required_documents"("is_active");

-- CreateIndex
CREATE INDEX "country_required_documents_is_required_idx" ON "country_required_documents"("is_required");

-- CreateIndex
CREATE UNIQUE INDEX "country_required_documents_country_code_name_key" ON "country_required_documents"("country_code", "name");

-- CreateIndex
CREATE INDEX "organizations_country_code_idx" ON "organizations"("country_code");

-- AddForeignKey
ALTER TABLE "organization_verification_requests" ADD CONSTRAINT "organization_verification_requests_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currency_rates"("currencyId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "country_required_documents" ADD CONSTRAINT "country_required_documents_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
