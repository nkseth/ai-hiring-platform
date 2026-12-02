-- DropIndex
DROP INDEX "job_users_email_job_id_organization_id_key";

-- Create partial unique index for active (non-deleted) candidates only
-- This allows soft-deleted candidates to be re-added with the same email/job/org combination
CREATE UNIQUE INDEX "unique_active_candidate_per_job" 
ON "job_users" ("email", "job_id", "organization_id") 
WHERE "deleted_at" IS NULL;
