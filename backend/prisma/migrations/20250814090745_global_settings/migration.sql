/*
  Warnings:

  - Added the required column `privacy` to the `settings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `privacy_updated_at` to the `settings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `terms` to the `settings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `terms_updated_at` to the `settings` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "settings" ADD COLUMN     "privacy" TEXT NOT NULL,
ADD COLUMN     "privacy_updated_at" TIMESTAMPTZ NOT NULL,
ADD COLUMN     "terms" TEXT NOT NULL,
ADD COLUMN     "terms_updated_at" TIMESTAMPTZ NOT NULL;
