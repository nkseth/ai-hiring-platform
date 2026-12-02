/*
  Warnings:

  - The values [SUBMITTED] on the enum `OrganizationVerificationStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- CreateEnum
CREATE TYPE "DocumentReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
BEGIN;
CREATE TYPE "OrganizationVerificationStatus_new" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'RESUBMITTED');
ALTER TABLE "organization_verification_requests" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "organization_verification_requests" ALTER COLUMN "status" TYPE "OrganizationVerificationStatus_new" USING ("status"::text::"OrganizationVerificationStatus_new");
ALTER TYPE "OrganizationVerificationStatus" RENAME TO "OrganizationVerificationStatus_old";
ALTER TYPE "OrganizationVerificationStatus_new" RENAME TO "OrganizationVerificationStatus";
DROP TYPE "OrganizationVerificationStatus_old";
ALTER TABLE "organization_verification_requests" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- CreateTable
CREATE TABLE "document_reviews" (
    "id" SERIAL NOT NULL,
    "verification_request_id" INTEGER NOT NULL,
    "document_name" VARCHAR(255) NOT NULL,
    "attachment_id" INTEGER,
    "status" "DocumentReviewStatus" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "reviewed_at" TIMESTAMPTZ,
    "reviewed_by" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "document_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "document_reviews_verification_request_id_idx" ON "document_reviews"("verification_request_id");

-- CreateIndex
CREATE INDEX "document_reviews_status_idx" ON "document_reviews"("status");

-- CreateIndex
CREATE UNIQUE INDEX "document_reviews_verification_request_id_document_name_key" ON "document_reviews"("verification_request_id", "document_name");

-- AddForeignKey
ALTER TABLE "document_reviews" ADD CONSTRAINT "document_reviews_verification_request_id_fkey" FOREIGN KEY ("verification_request_id") REFERENCES "organization_verification_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_reviews" ADD CONSTRAINT "document_reviews_attachment_id_fkey" FOREIGN KEY ("attachment_id") REFERENCES "attachment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_reviews" ADD CONSTRAINT "document_reviews_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
