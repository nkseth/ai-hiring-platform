-- AlterTable
ALTER TABLE "candidate_interviews" ADD COLUMN     "candidate_email" VARCHAR(255) NOT NULL DEFAULT '',
ADD COLUMN     "candidate_name" VARCHAR(255) NOT NULL DEFAULT '',
ADD COLUMN     "participant_emails" VARCHAR(255)[] DEFAULT ARRAY['']::VARCHAR(255)[],
ADD COLUMN     "timezone" VARCHAR(255) NOT NULL DEFAULT '';
