/*
  Warnings:

  - The `queue_id` column on the `level_attempts` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "level_attempts" DROP COLUMN "queue_id",
ADD COLUMN     "queue_id" INTEGER;
