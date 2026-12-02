/*
  Warnings:

  - The `status` column on the `level_attempts` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterEnum
ALTER TYPE "ProgressStatus" ADD VALUE 'CANCELED';

-- AlterTable
ALTER TABLE "level_attempts" DROP COLUMN "status",
ADD COLUMN     "status" "ProgressStatus" NOT NULL DEFAULT 'IN_PROGRESS';

-- AlterTable
ALTER TABLE "level_progress" ADD COLUMN     "description" TEXT,
ADD COLUMN     "name" TEXT NOT NULL DEFAULT 'default stage',
ADD COLUMN     "stage_type" "HiringStageType" NOT NULL DEFAULT 'SCREENING';

-- AlterTable
ALTER TABLE "stage_progress" ADD COLUMN     "description" TEXT,
ADD COLUMN     "name" TEXT NOT NULL DEFAULT 'default stage',
ADD COLUMN     "stage_type" "HiringStageType" NOT NULL DEFAULT 'SCREENING';

-- DropEnum
DROP TYPE "AssessmentStatus";

-- DropEnum
DROP TYPE "AttemptStatus";

-- DropEnum
DROP TYPE "CURRENCY";

-- CreateIndex
CREATE INDEX "level_attempts_status_idx" ON "level_attempts"("status");
