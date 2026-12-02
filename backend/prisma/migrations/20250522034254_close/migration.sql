-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "closed_at" TIMESTAMPTZ,
ADD COLUMN     "closed_by" INTEGER;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_closed_by_fkey" FOREIGN KEY ("closed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
