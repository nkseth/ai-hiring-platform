-- CreateEnum
CREATE TYPE "CoreServiceEnum" AS ENUM ('JOB_POSTING', 'ASSESSMENT', 'SOURCING', 'SCREENING', 'INTERVIEW', 'HIRING', 'OFFER', 'INTERVIEW_SCHEDULING', 'BACKGROUND_CHECK', 'REFERENCE_CHECK', 'DOCUMENT_VERIFICATION', 'OFFER_MANAGEMENT');

-- CreateTable
CREATE TABLE "organization_credits" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "service_type" "CoreServiceEnum" NOT NULL,
    "subscription_credits" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "booster_credits" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "consumed_credits" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "subscription_id" TEXT,
    "last_updated" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_credits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_transactions" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "service_type" "CoreServiceEnum" NOT NULL,
    "credit_type" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "transaction_type" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "subscription_id" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organization_credits_organization_id_idx" ON "organization_credits"("organization_id");

-- CreateIndex
CREATE INDEX "organization_credits_service_type_idx" ON "organization_credits"("service_type");

-- CreateIndex
CREATE INDEX "organization_credits_subscription_id_idx" ON "organization_credits"("subscription_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_credits_organization_id_service_type_key" ON "organization_credits"("organization_id", "service_type");

-- CreateIndex
CREATE INDEX "credit_transactions_organization_id_idx" ON "credit_transactions"("organization_id");

-- CreateIndex
CREATE INDEX "credit_transactions_service_type_idx" ON "credit_transactions"("service_type");

-- CreateIndex
CREATE INDEX "credit_transactions_credit_type_idx" ON "credit_transactions"("credit_type");

-- CreateIndex
CREATE INDEX "credit_transactions_transaction_type_idx" ON "credit_transactions"("transaction_type");

-- CreateIndex
CREATE INDEX "credit_transactions_created_at_idx" ON "credit_transactions"("created_at");

-- CreateIndex
CREATE INDEX "credit_transactions_subscription_id_idx" ON "credit_transactions"("subscription_id");

-- AddForeignKey
ALTER TABLE "organization_credits" ADD CONSTRAINT "organization_credits_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
