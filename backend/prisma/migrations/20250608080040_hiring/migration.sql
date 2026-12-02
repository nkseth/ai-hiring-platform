/*
  Warnings:

  - The values [HIRED] on the enum `currentStage` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "currentStage_new" AS ENUM ('SOURCING', 'SCREENING', 'INTERVIEW', 'ASSESSMENT', 'OFFER', 'HIRING', 'REJECTED');
ALTER TABLE "job_users" ALTER COLUMN "current_stage" DROP DEFAULT;
ALTER TABLE "job_users" ALTER COLUMN "current_stage" TYPE "currentStage_new" USING ("current_stage"::text::"currentStage_new");
ALTER TYPE "currentStage" RENAME TO "currentStage_old";
ALTER TYPE "currentStage_new" RENAME TO "currentStage";
DROP TYPE "currentStage_old";
ALTER TABLE "job_users" ALTER COLUMN "current_stage" SET DEFAULT 'SOURCING';
COMMIT;

-- AlterTable
CREATE SEQUENCE hiring_flow_levels_level_order_seq;
ALTER TABLE "hiring_flow_levels" ALTER COLUMN "level_order" SET DEFAULT nextval('hiring_flow_levels_level_order_seq');
ALTER SEQUENCE hiring_flow_levels_level_order_seq OWNED BY "hiring_flow_levels"."level_order";

-- AlterTable
CREATE SEQUENCE hiring_flow_stages_stage_order_seq;
ALTER TABLE "hiring_flow_stages" ALTER COLUMN "stage_order" SET DEFAULT nextval('hiring_flow_stages_stage_order_seq');
ALTER SEQUENCE hiring_flow_stages_stage_order_seq OWNED BY "hiring_flow_stages"."stage_order";
