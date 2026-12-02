-- CreateEnum
CREATE TYPE "WebhookProvider" AS ENUM ('CODEX', 'RECALL_AI', 'ELEVENLABS');

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" SERIAL NOT NULL,
    "provider" "WebhookProvider" NOT NULL,
    "dedup_key" VARCHAR(255) NOT NULL,
    "payload" JSONB NOT NULL,
    "received_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_provider_dedup_key_key" ON "webhook_events"("provider", "dedup_key");
