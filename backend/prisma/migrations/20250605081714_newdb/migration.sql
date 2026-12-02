/*
  Warnings:

  - The primary key for the `_CouponsForOrganizations` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `_CouponsUsed` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - A unique constraint covering the columns `[A,B]` on the table `_CouponsForOrganizations` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[A,B]` on the table `_CouponsUsed` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "_CouponsForOrganizations" DROP CONSTRAINT "_CouponsForOrganizations_AB_pkey";

-- AlterTable
ALTER TABLE "_CouponsUsed" DROP CONSTRAINT "_CouponsUsed_AB_pkey";

-- CreateIndex
CREATE UNIQUE INDEX "_CouponsForOrganizations_AB_unique" ON "_CouponsForOrganizations"("A", "B");

-- CreateIndex
CREATE UNIQUE INDEX "_CouponsUsed_AB_unique" ON "_CouponsUsed"("A", "B");
