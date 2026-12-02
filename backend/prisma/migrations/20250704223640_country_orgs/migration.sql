-- AlterEnum
ALTER TYPE "OrganizationVerificationStatus" ADD VALUE 'SUBMITTED';

-- AlterTable
ALTER TABLE "country_required_documents" ADD COLUMN     "country" VARCHAR(255) NOT NULL DEFAULT 'United States';

-- AlterTable
ALTER TABLE "organizations" ALTER COLUMN "country" SET DEFAULT 'United States',
ALTER COLUMN "country_code" SET DEFAULT 'US';
