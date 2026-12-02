import { getRoles } from '@/lib/actions/rbac';
import { rolesCache } from '@/lib/searchparams';
import { RolesTable } from './roles-table';
import { columns } from './roles-table/columns';

export default async function RolesListing() {
  const page = rolesCache.get('page');
  const pageSize = rolesCache.get('pageSize');
  const search = rolesCache.get('search');
  const sortBy = rolesCache.get('sortBy');
  const sortOrder = rolesCache.get('sortOrder');

  const filters = {
    page,
    pageSize,
    search: search ?? undefined,
    sortBy: sortBy as 'id' | 'createdAt' | 'updatedAt' | 'name' | undefined,
    sortOrder
  };

  const data = await getRoles(filters);

  const totalItems = data?.pagination?.total || 0;
  const roles = data?.data || [];

  return <RolesTable data={roles} totalItems={totalItems} columns={columns} />;
}
