-- Add index on checksum for faster lookups if it doesn't already exist
CREATE INDEX IF NOT EXISTS "attachment_checksum_idx" ON "attachment" ("checksum");
