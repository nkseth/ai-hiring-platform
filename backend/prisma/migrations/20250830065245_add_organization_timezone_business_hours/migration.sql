-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "business_hours" JSONB,
ADD COLUMN     "timezone" VARCHAR(100);

-- CreateIndex
CREATE INDEX "organizations_timezone_idx" ON "organizations"("timezone");
