-- AlterTable
ALTER TABLE "level_attempts" ADD COLUMN     "feedback_notes" TEXT;

-- AlterTable
ALTER TABLE "level_progress" ADD COLUMN     "feedback_notes" TEXT;

-- AlterTable
ALTER TABLE "stage_progress" ADD COLUMN     "feedback_notes" TEXT;
