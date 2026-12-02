-- AlterTable
ALTER TABLE "analysis_queue" ADD COLUMN     "attemptId" INTEGER;

-- CreateIndex
CREATE INDEX "analysis_queue_attemptId_idx" ON "analysis_queue"("attemptId");

-- AddForeignKey
ALTER TABLE "analysis_queue" ADD CONSTRAINT "analysis_queue_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "level_attempts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
