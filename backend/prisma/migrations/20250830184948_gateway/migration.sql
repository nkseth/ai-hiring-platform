-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "paymentGateway" "PaymentGatewayEnum" NOT NULL DEFAULT 'STRIPE',
ADD COLUMN     "payment_gateway_customer_id" VARCHAR(255);
