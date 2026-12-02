-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_generated_password_by_admin" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "agent_phone_mappings" (
    "id" SERIAL NOT NULL,
    "agent_id" VARCHAR(100) NOT NULL,
    "phone_no_id" VARCHAR(100) NOT NULL,
    "country_code" VARCHAR(5) NOT NULL,
    "country" VARCHAR(100) NOT NULL,
    "phone_number" VARCHAR(20),
    "provider" VARCHAR(50) DEFAULT 'Twilio',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "priority" SMALLINT NOT NULL DEFAULT 1,
    "max_concurrent_calls" INTEGER DEFAULT 5,
    "timezone" VARCHAR(50),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" INTEGER,

    CONSTRAINT "agent_phone_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "agent_phone_mappings_country_code_idx" ON "agent_phone_mappings"("country_code");

-- CreateIndex
CREATE INDEX "agent_phone_mappings_agent_id_idx" ON "agent_phone_mappings"("agent_id");

-- CreateIndex
CREATE INDEX "agent_phone_mappings_phone_no_id_idx" ON "agent_phone_mappings"("phone_no_id");

-- CreateIndex
CREATE INDEX "agent_phone_mappings_is_active_idx" ON "agent_phone_mappings"("is_active");

-- CreateIndex
CREATE INDEX "agent_phone_mappings_priority_idx" ON "agent_phone_mappings"("priority");

-- CreateIndex
CREATE INDEX "agent_phone_mappings_provider_idx" ON "agent_phone_mappings"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "agent_phone_mappings_agent_id_country_code_key" ON "agent_phone_mappings"("agent_id", "country_code");

-- AddForeignKey
ALTER TABLE "agent_phone_mappings" ADD CONSTRAINT "agent_phone_mappings_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
