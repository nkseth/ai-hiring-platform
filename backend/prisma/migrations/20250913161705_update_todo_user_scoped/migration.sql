/*
  Warnings:

  - You are about to drop the column `organization_id` on the `todos` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "todos" DROP CONSTRAINT "todos_organization_id_fkey";

-- DropIndex
DROP INDEX "todos_user_id_organization_id_idx";

-- AlterTable
ALTER TABLE "todos" DROP COLUMN "organization_id";

-- CreateIndex
CREATE INDEX "todos_user_id_idx" ON "todos"("user_id");
