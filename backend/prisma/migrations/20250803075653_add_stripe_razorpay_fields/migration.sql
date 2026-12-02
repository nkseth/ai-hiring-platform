-- AlterTable
ALTER TABLE "billing_plans" ADD COLUMN     "razorpay_plan_id" VARCHAR(255),
ADD COLUMN     "stripe_price_id" VARCHAR(255),
ADD COLUMN     "stripe_product_id" VARCHAR(255);
