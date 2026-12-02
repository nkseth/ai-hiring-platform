/*
  Warnings:

  - You are about to drop the column `flow` on the `org_hiring_flow` table. All the data in the column will be lost.
  - Added the required column `created_by` to the `org_hiring_flow` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `org_hiring_flow` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "HiringStageType" AS ENUM ('SOURCING', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRING');

-- CreateEnum
CREATE TYPE "screeningStageOption" AS ENUM ('MANUAL', 'AI_VERIFICATION', 'AI_SCREENING', 'AI_INTERVIEW');

-- CreateEnum
CREATE TYPE "interViewStageOption" AS ENUM ('TECHNICAL', 'NONTECHNICAL');

-- CreateEnum
CREATE TYPE "assessmentStageOption" AS ENUM ('TECHNICAL', 'NONTECHNICAL');

-- AlterTable
ALTER TABLE "org_hiring_flow" DROP COLUMN "flow",
ADD COLUMN     "created_by" INTEGER NOT NULL,
ADD COLUMN     "created_by_name" VARCHAR(100),
ADD COLUMN     "deleted_at" TIMESTAMPTZ,
ADD COLUMN     "deleted_by" INTEGER,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_default" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "name" VARCHAR(255) NOT NULL,
ADD COLUMN     "updated_by" INTEGER,
ADD COLUMN     "updated_by_name" VARCHAR(100);

-- CreateTable
CREATE TABLE "hiring_flow_stages" (
    "id" SERIAL NOT NULL,
    "org_hiring_flow_id" INTEGER NOT NULL,
    "stage_name" TEXT NOT NULL,
    "stage_order" INTEGER NOT NULL,
    "stage_type" "HiringStageType" NOT NULL DEFAULT 'SCREENING',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "hiring_flow_stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hiring_flow_levels" (
    "id" SERIAL NOT NULL,
    "org_hiring_flow_id" INTEGER NOT NULL,
    "hiring_flow_stages_id" INTEGER NOT NULL,
    "sourcing_stage_option" "screeningStageOption" DEFAULT 'MANUAL',
    "interview_stage_option" "interViewStageOption" DEFAULT 'NONTECHNICAL',
    "assessment_stage_option" "assessmentStageOption" DEFAULT 'TECHNICAL',
    "stage_id" INTEGER NOT NULL,
    "level_name" TEXT NOT NULL,
    "level_description" TEXT,
    "level_type" TEXT,
    "level_status" TEXT NOT NULL,
    "level_order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "hiring_flow_levels_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_name" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_name");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_created_at" ON "hiring_flow_stages"("org_hiring_flow_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_updated_at" ON "hiring_flow_stages"("org_hiring_flow_id", "updated_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_name_order" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_name", "stage_order");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order_name" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order", "stage_name");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order_created_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order", "created_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order_updated_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order", "updated_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_name_created_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_name", "created_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_name_updated_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_name", "updated_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_created_updated_at" ON "hiring_flow_stages"("org_hiring_flow_id", "created_at", "updated_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order_name_created_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order", "stage_name", "created_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order_name_updated_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order", "stage_name", "updated_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order_created_updated_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order", "created_at", "updated_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_name_created_updated_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_name", "created_at", "updated_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order_name_created_updated_at" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order", "stage_name", "created_at", "updated_at");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_created_updated_stage_order" ON "hiring_flow_stages"("org_hiring_flow_id", "created_at", "updated_at", "stage_order");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_created_updated_stage_name" ON "hiring_flow_stages"("org_hiring_flow_id", "created_at", "updated_at", "stage_name");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_created_updated_stage_order_name" ON "hiring_flow_stages"("org_hiring_flow_id", "created_at", "updated_at", "stage_order", "stage_name");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_name_created_updated_stage_order" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_name", "created_at", "updated_at", "stage_order");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_order_created_updated_stage_name" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order", "created_at", "updated_at", "stage_name");

-- CreateIndex
CREATE INDEX "idx_org_hiring_flow_stage_name_order_created_updated" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_name", "stage_order", "created_at", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "hiring_flow_stages_org_hiring_flow_id_stage_order_key" ON "hiring_flow_stages"("org_hiring_flow_id", "stage_order");

-- CreateIndex
CREATE UNIQUE INDEX "hiring_flow_levels_org_hiring_flow_id_stage_id_level_order_key" ON "hiring_flow_levels"("org_hiring_flow_id", "stage_id", "level_order");

-- AddForeignKey
ALTER TABLE "hiring_flow_stages" ADD CONSTRAINT "hiring_flow_stages_org_hiring_flow_id_fkey" FOREIGN KEY ("org_hiring_flow_id") REFERENCES "org_hiring_flow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hiring_flow_levels" ADD CONSTRAINT "hiring_flow_levels_org_hiring_flow_id_fkey" FOREIGN KEY ("org_hiring_flow_id") REFERENCES "org_hiring_flow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hiring_flow_levels" ADD CONSTRAINT "hiring_flow_levels_hiring_flow_stages_id_fkey" FOREIGN KEY ("hiring_flow_stages_id") REFERENCES "hiring_flow_stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
