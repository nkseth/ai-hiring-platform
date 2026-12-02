-- AlterTable
ALTER TABLE "users" ADD COLUMN     "temp_login_expires_at" TIMESTAMPTZ,
ADD COLUMN     "temp_login_otp" VARCHAR(10),
ADD COLUMN     "temp_login_token" VARCHAR(255),
ADD COLUMN     "temp_otp_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "temp_token_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "temp_token_last_attempt" TIMESTAMPTZ;

-- CreateIndex
CREATE INDEX "users_temp_login_token_idx" ON "users"("temp_login_token");

-- CreateIndex
CREATE INDEX "users_temp_login_expires_at_idx" ON "users"("temp_login_expires_at");
