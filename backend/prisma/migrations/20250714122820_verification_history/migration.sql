-- DropIndex
DROP INDEX "document_reviews_verification_request_id_document_name_key";

-- AlterTable
ALTER TABLE "document_reviews" ADD COLUMN     "is_latest_submission" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "submission_version" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "document_reviews_verification_request_id_document_name_is_l_idx" ON "document_reviews"("verification_request_id", "document_name", "is_latest_submission");
