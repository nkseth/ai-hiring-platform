-- CreateTable
CREATE TABLE "gateway_subscriptions" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "gateway_type" TEXT NOT NULL,
    "gateway_id" TEXT NOT NULL,
    "gateway_plan_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "current_period_start" TIMESTAMPTZ NOT NULL,
    "current_period_end" TIMESTAMPTZ NOT NULL,
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "gateway_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gateway_credit_transactions" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "user_id" INTEGER,
    "type" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "description" TEXT,
    "reference" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gateway_credit_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gateway_credit_boosts" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "gateway_type" TEXT NOT NULL,
    "gateway_id" TEXT NOT NULL,
    "credits" DOUBLE PRECISION NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ,

    CONSTRAINT "gateway_credit_boosts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "gateway_subscriptions_organization_id_idx" ON "gateway_subscriptions"("organization_id");

-- CreateIndex
CREATE INDEX "gateway_subscriptions_gateway_type_idx" ON "gateway_subscriptions"("gateway_type");

-- CreateIndex
CREATE INDEX "gateway_subscriptions_status_idx" ON "gateway_subscriptions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "gateway_subscriptions_gateway_type_gateway_id_key" ON "gateway_subscriptions"("gateway_type", "gateway_id");

-- CreateIndex
CREATE INDEX "gateway_credit_transactions_organization_id_idx" ON "gateway_credit_transactions"("organization_id");

-- CreateIndex
CREATE INDEX "gateway_credit_transactions_user_id_idx" ON "gateway_credit_transactions"("user_id");

-- CreateIndex
CREATE INDEX "gateway_credit_transactions_type_idx" ON "gateway_credit_transactions"("type");

-- CreateIndex
CREATE INDEX "gateway_credit_transactions_created_at_idx" ON "gateway_credit_transactions"("created_at");

-- CreateIndex
CREATE INDEX "gateway_credit_boosts_organization_id_idx" ON "gateway_credit_boosts"("organization_id");

-- CreateIndex
CREATE INDEX "gateway_credit_boosts_gateway_type_idx" ON "gateway_credit_boosts"("gateway_type");

-- CreateIndex
CREATE INDEX "gateway_credit_boosts_status_idx" ON "gateway_credit_boosts"("status");

-- CreateIndex
CREATE UNIQUE INDEX "gateway_credit_boosts_gateway_type_gateway_id_key" ON "gateway_credit_boosts"("gateway_type", "gateway_id");

-- AddForeignKey
ALTER TABLE "gateway_subscriptions" ADD CONSTRAINT "gateway_subscriptions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gateway_credit_transactions" ADD CONSTRAINT "gateway_credit_transactions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gateway_credit_transactions" ADD CONSTRAINT "gateway_credit_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gateway_credit_boosts" ADD CONSTRAINT "gateway_credit_boosts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
