-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "JobUserStageStatus" ADD VALUE 'SCREENED';
ALTER TYPE "JobUserStageStatus" ADD VALUE 'HOLD';
ALTER TYPE "JobUserStageStatus" ADD VALUE 'FOLLOW_UP';
ALTER TYPE "JobUserStageStatus" ADD VALUE 'OFFER_EXTENDED';
ALTER TYPE "JobUserStageStatus" ADD VALUE 'OFFER_GHOST';
ALTER TYPE "JobUserStageStatus" ADD VALUE 'NEGOTIATION';
