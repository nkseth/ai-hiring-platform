-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "org_hiring_flow_id" INTEGER;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_org_hiring_flow_id_fkey" FOREIGN KEY ("org_hiring_flow_id") REFERENCES "org_hiring_flow"("id") ON DELETE SET NULL ON UPDATE CASCADE;
