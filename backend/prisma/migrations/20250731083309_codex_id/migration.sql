-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "codexOrgId" INTEGER;

-- CreateIndex
CREATE INDEX "organizations_codexOrgId_idx" ON "organizations"("codexOrgId");
