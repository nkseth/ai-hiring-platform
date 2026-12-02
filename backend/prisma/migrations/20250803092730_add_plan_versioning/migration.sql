-- AlterTable
ALTER TABLE "billing_plans" ADD COLUMN     "deprecated_at" TIMESTAMPTZ,
ADD COLUMN     "is_deprecated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "parent_plan_id" INTEGER,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "billing_plans_parent_plan_id_idx" ON "billing_plans"("parent_plan_id");

-- CreateIndex
CREATE INDEX "billing_plans_version_idx" ON "billing_plans"("version");

-- CreateIndex
CREATE INDEX "billing_plans_is_deprecated_idx" ON "billing_plans"("is_deprecated");

-- CreateIndex
CREATE INDEX "billing_plans_parent_plan_id_version_idx" ON "billing_plans"("parent_plan_id", "version");

-- AddForeignKey
ALTER TABLE "billing_plans" ADD CONSTRAINT "billing_plans_parent_plan_id_fkey" FOREIGN KEY ("parent_plan_id") REFERENCES "billing_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
