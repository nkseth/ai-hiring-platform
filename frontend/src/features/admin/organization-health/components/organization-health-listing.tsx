import { getOrganizationHealthSummary } from '@/lib/actions/admin/organization-health';
import { organizationHealthCache } from '@/lib/searchparams';
import { OrganizationHealthTable } from './organization-health-table';

export default async function OrganizationHealthListing() {
  const page = organizationHealthCache.get('page');
  const pageSize = organizationHealthCache.get('pageSize');
  const search = organizationHealthCache.get('search');
  const sortBy = organizationHealthCache.get('sortBy');
  const sortOrder = organizationHealthCache.get('sortOrder');

  const result = await getOrganizationHealthSummary({
    page,
    pageSize,
    search: search?.trim() || undefined,
    sortBy,
    sortOrder
  });

  const organizations = result.data || [];
  const totalItems = result.pagination?.total || 0;

  return (
    <OrganizationHealthTable data={organizations} totalItems={totalItems} />
  );
}
