-- AlterTable
ALTER TABLE "_CouponsForOrganizations" ADD CONSTRAINT "_CouponsForOrganizations_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "_CouponsForOrganizations_AB_unique";

-- AlterTable
ALTER TABLE "_CouponsUsed" ADD CONSTRAINT "_CouponsUsed_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "_CouponsUsed_AB_unique";

-- CreateTable
CREATE TABLE "DummyData" (
    "id" SERIAL NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DummyData_pkey" PRIMARY KEY ("id")
);
