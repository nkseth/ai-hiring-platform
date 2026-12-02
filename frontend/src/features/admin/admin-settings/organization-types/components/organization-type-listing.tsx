import { getOrganizationTypes } from '@/lib/actions/admin/admin';
import { organizationTypesCache } from '@/lib/searchparams';
import { OrganizationTypesTable } from './organization-type-table';
import { columns } from './organization-type-table/columns';

export default async function OrganizationTypesListing() {
  // Get search params from cache
  const search = organizationTypesCache.get('search') ?? undefined;
  const name = organizationTypesCache.get('name') ?? undefined;
  const isActive = organizationTypesCache.get('isActive') ?? undefined;

  // Fetch data with filters
  const data = await getOrganizationTypes(search, name, isActive);

  // For APIs without pagination, we'll just use the array length
  const organizationTypes = data.data || [];
  const totalItems = data.pagination?.total || 0;

  return (
    <OrganizationTypesTable
      data={organizationTypes}
      totalItems={totalItems}
      columns={columns}
    />
  );
}
