/*
  Warnings:

  - You are about to drop the column `analysis` on the `profiles` table. All the data in the column will be lost.
  - You are about to drop the column `interview_analysis` on the `profiles` table. All the data in the column will be lost.
  - You are about to drop the column `resume` on the `profiles` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "profiles" DROP CONSTRAINT "profiles_resume_fkey";

-- DropIndex
DROP INDEX "profiles_resume_idx";

-- AlterTable
ALTER TABLE "interviews" ADD COLUMN     "job_fit_reason" TEXT,
ADD COLUMN     "job_fit_score" INTEGER;

-- AlterTable
ALTER TABLE "profiles" DROP COLUMN "analysis",
DROP COLUMN "interview_analysis",
DROP COLUMN "resume";
