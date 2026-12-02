-- AlterTable
ALTER TABLE "hiring_flow_levels" ALTER COLUMN "level_order" DROP DEFAULT;
DROP SEQUENCE "hiring_flow_levels_level_order_seq";

-- AlterTable
ALTER TABLE "hiring_flow_stages" ALTER COLUMN "stage_order" DROP DEFAULT;
DROP SEQUENCE "hiring_flow_stages_stage_order_seq";
