-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "is_paid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "last_payment_date" TIMESTAMPTZ,
ADD COLUMN     "payment_status" "PaymentStatusEnum",
ADD COLUMN     "subscription_status" "SubscriptionStatus";

-- CreateTable
CREATE TABLE "billing_subscriptions" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "billing_plan_id" TEXT,
    "gateway_type" "PaymentGatewayEnum" NOT NULL,
    "gateway_subscription_id" TEXT NOT NULL,
    "status" "SubscriptionStatus" NOT NULL,
    "current_period_start" TIMESTAMPTZ NOT NULL,
    "current_period_end" TIMESTAMPTZ NOT NULL,
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "cancelled_at" TIMESTAMPTZ,
    "gateway_data" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "billing_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_transactions" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "billing_plan_id" TEXT,
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "status" "PaymentStatusEnum" NOT NULL,
    "gateway_type" "PaymentGatewayEnum" NOT NULL,
    "gateway_transaction_id" TEXT NOT NULL,
    "gateway_data" JSONB,
    "invoice_id" TEXT,
    "failure_reason" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "billing_subscriptions_organization_id_idx" ON "billing_subscriptions"("organization_id");

-- CreateIndex
CREATE INDEX "billing_subscriptions_gateway_type_idx" ON "billing_subscriptions"("gateway_type");

-- CreateIndex
CREATE INDEX "billing_subscriptions_status_idx" ON "billing_subscriptions"("status");

-- CreateIndex
CREATE INDEX "billing_subscriptions_gateway_subscription_id_idx" ON "billing_subscriptions"("gateway_subscription_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_subscriptions_gateway_subscription_id_gateway_type_key" ON "billing_subscriptions"("gateway_subscription_id", "gateway_type");

-- CreateIndex
CREATE INDEX "billing_transactions_organization_id_idx" ON "billing_transactions"("organization_id");

-- CreateIndex
CREATE INDEX "billing_transactions_gateway_transaction_id_idx" ON "billing_transactions"("gateway_transaction_id");

-- CreateIndex
CREATE INDEX "billing_transactions_gateway_type_idx" ON "billing_transactions"("gateway_type");

-- CreateIndex
CREATE INDEX "billing_transactions_status_idx" ON "billing_transactions"("status");

-- CreateIndex
CREATE INDEX "billing_transactions_created_at_idx" ON "billing_transactions"("created_at");

-- AddForeignKey
ALTER TABLE "billing_subscriptions" ADD CONSTRAINT "billing_subscriptions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_transactions" ADD CONSTRAINT "billing_transactions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
