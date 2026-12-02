import { getAdminRoles } from '@/lib/actions/admin/rbac';
import { adminRolesCache } from '@/lib/searchparams';
import { AdminRolesTable } from './admin-roles-table';
import { columns } from './admin-roles-table/columns';

export default async function AdminRolesListing() {
  const search = adminRolesCache.get('search');

  const data = await getAdminRoles();
  let roles = data?.data || [];

  if (search) {
    const lower = search.toLowerCase();
    roles = roles.filter(
      (r) =>
        r.name.toLowerCase().includes(lower) ||
        (r.description ?? '').toLowerCase().includes(lower)
    );
  }

  return (
    <AdminRolesTable
      data={roles}
      totalItems={roles.length}
      columns={columns}
    />
  );
}
