-- Drop 22 composite indexes on hiring_flow_stages that were added mechanically
-- (every permutation of org_hiring_flow_id + stage_name/stage_order/created_at/updated_at)
-- but match no actual query in the codebase. Every real query filters by
-- org_hiring_flow_id alone or org_hiring_flow_id + stage_order, both already
-- covered by the hiring_flow_stages_org_hiring_flow_id_stage_order_key unique
-- index, which is NOT touched by this migration.

DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_name";
DROP INDEX IF EXISTS "idx_org_hiring_flow_created_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_updated_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_name_order";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order_name";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order_created_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order_updated_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_name_created_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_name_updated_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_created_updated_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order_name_created_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order_name_updated_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order_created_updated_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_name_created_updated_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order_name_created_updated_at";
DROP INDEX IF EXISTS "idx_org_hiring_flow_created_updated_stage_order";
DROP INDEX IF EXISTS "idx_org_hiring_flow_created_updated_stage_name";
DROP INDEX IF EXISTS "idx_org_hiring_flow_created_updated_stage_order_name";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_name_created_updated_stage_order";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_order_created_updated_stage_name";
DROP INDEX IF EXISTS "idx_org_hiring_flow_stage_name_order_created_updated";
