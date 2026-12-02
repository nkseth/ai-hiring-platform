/*
  Warnings:

  - You are about to drop the column `score` on the `level_attempts` table. All the data in the column will be lost.
  - You are about to drop the column `best_attempt_id` on the `level_progress` table. All the data in the column will be lost.
  - You are about to drop the column `best_score` on the `level_progress` table. All the data in the column will be lost.
  - You are about to drop the column `current_attempt_no` on the `level_progress` table. All the data in the column will be lost.
  - You are about to drop the column `feedbackVisibility` on the `level_progress` table. All the data in the column will be lost.
  - You are about to drop the column `feedback_notes` on the `level_progress` table. All the data in the column will be lost.
  - You are about to drop the column `max_attempts` on the `level_progress` table. All the data in the column will be lost.
  - You are about to drop the column `feedbackVisibility` on the `stage_progress` table. All the data in the column will be lost.
  - You are about to drop the column `feedback_notes` on the `stage_progress` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "level_attempts" DROP COLUMN "score",
ADD COLUMN     "attemptScore" DECIMAL(65,30),
ADD COLUMN     "processed_data" JSONB,
ADD COLUMN     "queue_id" VARCHAR(100),
ADD COLUMN     "raw_data" JSONB;

-- AlterTable
ALTER TABLE "level_progress" DROP COLUMN "best_attempt_id",
DROP COLUMN "best_score",
DROP COLUMN "current_attempt_no",
DROP COLUMN "feedbackVisibility",
DROP COLUMN "feedback_notes",
DROP COLUMN "max_attempts",
ADD COLUMN     "level_score" DECIMAL(65,30);

-- AlterTable
ALTER TABLE "stage_progress" DROP COLUMN "feedbackVisibility",
DROP COLUMN "feedback_notes";
