-- CreateEnum
CREATE TYPE "ServiceCategoryEnum" AS ENUM ('CORE', 'AI', 'VERIFICATION', 'ASSESSMENT', 'COMMUNICATION');

-- CreateTable
CREATE TABLE "services" (
    "id" SERIAL NOT NULL,
    "name" "ServiceNameEnum" NOT NULL,
    "display_name" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "category" "ServiceCategoryEnum" NOT NULL,
    "is_core" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "default_credits" DECIMAL(10,2) NOT NULL,
    "unit_cost" DECIMAL(10,4) NOT NULL,
    "features" JSONB NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" INTEGER,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "services_name_key" ON "services"("name");

-- CreateIndex
CREATE INDEX "services_name_idx" ON "services"("name");

-- CreateIndex
CREATE INDEX "services_is_active_idx" ON "services"("is_active");

-- CreateIndex
CREATE INDEX "services_is_core_idx" ON "services"("is_core");

-- CreateIndex
CREATE INDEX "services_created_at_idx" ON "services"("created_at");

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_plan_services" ADD CONSTRAINT "billing_plan_services_service_name_fkey" FOREIGN KEY ("service_name") REFERENCES "services"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_service_name_fkey" FOREIGN KEY ("service_name") REFERENCES "services"("name") ON DELETE RESTRICT ON UPDATE CASCADE;
