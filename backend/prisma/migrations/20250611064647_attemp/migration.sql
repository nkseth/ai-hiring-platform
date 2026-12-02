/*
  Warnings:

  - You are about to drop the column `attempt_number` on the `level_attempts` table. All the data in the column will be lost.
  - You are about to drop the `assessments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `attempt_feedback` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "assessments" DROP CONSTRAINT "assessments_attempt_id_fkey";

-- DropForeignKey
ALTER TABLE "attempt_feedback" DROP CONSTRAINT "attempt_feedback_attempt_id_fkey";

-- DropForeignKey
ALTER TABLE "attempt_feedback" DROP CONSTRAINT "attempt_feedback_provider_id_fkey";

-- DropForeignKey
ALTER TABLE "level_progress" DROP CONSTRAINT "level_progress_best_attempt_id_fkey";

-- DropIndex
DROP INDEX "level_attempts_level_progress_id_attempt_number_key";

-- AlterTable
ALTER TABLE "level_attempts" DROP COLUMN "attempt_number",
ADD COLUMN     "feedbackVisibility" "FeedbackVisibility" NOT NULL DEFAULT 'INTERNAL',
ADD COLUMN     "summary_feedback" TEXT;

-- DropTable
DROP TABLE "assessments";

-- DropTable
DROP TABLE "attempt_feedback";
