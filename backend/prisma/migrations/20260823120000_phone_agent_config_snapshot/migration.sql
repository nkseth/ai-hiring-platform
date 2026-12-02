-- Persist phone-agent conversation config in HireFlow. ElevenLabs is a push target, not source of truth.
ALTER TABLE "agent_phone_mappings" ADD COLUMN IF NOT EXISTS "agent_config" JSONB;
ALTER TABLE "agent_phone_mappings" ADD COLUMN IF NOT EXISTS "agent_snapshot" JSONB;
