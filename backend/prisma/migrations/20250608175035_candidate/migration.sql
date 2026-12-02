/*
  Warnings:

  - You are about to drop the column `candidateScreeningStateId` on the `analysis_queue` table. All the data in the column will be lost.
  - You are about to drop the column `feedback_visibility` on the `candidate_progress` table. All the data in the column will be lost.
  - You are about to drop the column `feedback_visibility` on the `level_progress` table. All the data in the column will be lost.
  - You are about to drop the column `feedback_visibility` on the `stage_progress` table. All the data in the column will be lost.
  - You are about to drop the `job_user_screening_stage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `job_user_screening_stage_attempts` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `job_user_screening_stage_levels` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `job_user_souring_stage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `job_user_souring_stage_data` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "analysis_queue" DROP CONSTRAINT "analysis_queue_candidateScreeningStateId_fkey";

-- DropForeignKey
ALTER TABLE "analysis_queue" DROP CONSTRAINT "analysis_queue_jobUserSouringStageId_fkey";

-- DropForeignKey
ALTER TABLE "job_user_screening_stage" DROP CONSTRAINT "job_user_screening_stage_job_user_id_fkey";

-- DropForeignKey
ALTER TABLE "job_user_screening_stage_attempts" DROP CONSTRAINT "job_user_screening_stage_attempts_candidate_screening_stat_fkey";

-- DropForeignKey
ALTER TABLE "job_user_screening_stage_levels" DROP CONSTRAINT "job_user_screening_stage_levels_candidate_screening_state__fkey";

-- DropForeignKey
ALTER TABLE "job_user_souring_stage" DROP CONSTRAINT "job_user_souring_stage_job_user_id_fkey";

-- DropForeignKey
ALTER TABLE "job_user_souring_stage_data" DROP CONSTRAINT "job_user_souring_stage_data_job_user_id_fkey";

-- DropForeignKey
ALTER TABLE "job_user_souring_stage_data" DROP CONSTRAINT "job_user_souring_stage_data_sourcing_stage_id_fkey";

-- AlterTable
ALTER TABLE "analysis_queue" DROP COLUMN "candidateScreeningStateId";

-- AlterTable
ALTER TABLE "candidate_progress" DROP COLUMN "feedback_visibility",
ADD COLUMN     "feedbackVisibility" "FeedbackVisibility" NOT NULL DEFAULT 'INTERNAL';

-- AlterTable
ALTER TABLE "level_progress" DROP COLUMN "feedback_visibility",
ADD COLUMN     "feedbackVisibility" "FeedbackVisibility" NOT NULL DEFAULT 'INTERNAL';

-- AlterTable
ALTER TABLE "stage_progress" DROP COLUMN "feedback_visibility",
ADD COLUMN     "feedbackVisibility" "FeedbackVisibility" NOT NULL DEFAULT 'INTERNAL';

-- DropTable
DROP TABLE "job_user_screening_stage";

-- DropTable
DROP TABLE "job_user_screening_stage_attempts";

-- DropTable
DROP TABLE "job_user_screening_stage_levels";

-- DropTable
DROP TABLE "job_user_souring_stage";

-- DropTable
DROP TABLE "job_user_souring_stage_data";

-- DropEnum
DROP TYPE "CandidateSourcingStageStatus";
