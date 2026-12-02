-- Fix #3: Remove global name uniqueness (allows same role name across orgs)
DROP INDEX IF EXISTS "roles_name_key";

-- Fix #4: Replace per-role constraints with single-role-per-user-per-org constraint
DROP INDEX IF EXISTS "user_roles_user_id_role_id_key";
DROP INDEX IF EXISTS "user_roles_user_id_role_id_tenant_id_key";
CREATE UNIQUE INDEX "user_roles_user_id_tenant_id_key" ON "user_roles"("user_id", "tenant_id");
