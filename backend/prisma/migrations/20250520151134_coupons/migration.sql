/*
  Warnings:

  - Added the required column `is_active` to the `coupons` table without a default value. This is not possible if the table is not empty.
  - Added the required column `one_time` to the `coupons` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "coupons" ADD COLUMN     "is_active" BOOLEAN NOT NULL,
ADD COLUMN     "one_time" BOOLEAN NOT NULL,
ADD COLUMN     "organization_id" INTEGER,
ADD COLUMN     "specific_organizations" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "_CouponsUsed" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CouponsUsed_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_CouponsForOrganizations" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CouponsForOrganizations_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_CouponsUsed_B_index" ON "_CouponsUsed"("B");

-- CreateIndex
CREATE INDEX "_CouponsForOrganizations_B_index" ON "_CouponsForOrganizations"("B");

-- AddForeignKey
ALTER TABLE "_CouponsUsed" ADD CONSTRAINT "_CouponsUsed_A_fkey" FOREIGN KEY ("A") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CouponsUsed" ADD CONSTRAINT "_CouponsUsed_B_fkey" FOREIGN KEY ("B") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CouponsForOrganizations" ADD CONSTRAINT "_CouponsForOrganizations_A_fkey" FOREIGN KEY ("A") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CouponsForOrganizations" ADD CONSTRAINT "_CouponsForOrganizations_B_fkey" FOREIGN KEY ("B") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
