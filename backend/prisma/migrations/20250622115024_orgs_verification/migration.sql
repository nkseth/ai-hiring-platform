-- CreateEnum
CREATE TYPE "OrganizationVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "level_attempts" ADD COLUMN     "metadata" JSONB;

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "currency_id" INTEGER;

-- CreateTable
CREATE TABLE "organization_verification_requests" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "status" "OrganizationVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "pan_card" TEXT NOT NULL,
    "gst_certificate" TEXT NOT NULL,
    "cif_document" TEXT,
    "other_documents" TEXT[],
    "currency_id" INTEGER NOT NULL,
    "rejection_reason" TEXT,
    "submitted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ,
    "reviewed_by" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organization_verification_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organization_verification_requests_status_idx" ON "organization_verification_requests"("status");

-- CreateIndex
CREATE INDEX "organization_verification_requests_submitted_at_idx" ON "organization_verification_requests"("submitted_at");

-- CreateIndex
CREATE INDEX "organization_verification_requests_organization_id_idx" ON "organization_verification_requests"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_verification_requests_organization_id_key" ON "organization_verification_requests"("organization_id");

-- CreateIndex
CREATE INDEX "organizations_currency_id_idx" ON "organizations"("currency_id");

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currency_rates"("currencyId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_verification_requests" ADD CONSTRAINT "organization_verification_requests_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_verification_requests" ADD CONSTRAINT "organization_verification_requests_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currency_rates"("currencyId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_verification_requests" ADD CONSTRAINT "organization_verification_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
