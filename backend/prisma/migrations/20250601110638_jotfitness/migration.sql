/*
  Warnings:

  - You are about to drop the column `job_fit_reason` on the `interviews` table. All the data in the column will be lost.
  - You are about to drop the column `job_fit_score` on the `interviews` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "interviews" DROP COLUMN "job_fit_reason",
DROP COLUMN "job_fit_score";

-- AlterTable
ALTER TABLE "job_users" ADD COLUMN     "job_fit_reason" TEXT,
ADD COLUMN     "job_fit_score" INTEGER;
