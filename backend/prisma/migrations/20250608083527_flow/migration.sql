-- AddForeignKey
ALTER TABLE "org_hiring_flow" ADD CONSTRAINT "org_hiring_flow_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_hiring_flow" ADD CONSTRAINT "org_hiring_flow_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_hiring_flow" ADD CONSTRAINT "org_hiring_flow_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
