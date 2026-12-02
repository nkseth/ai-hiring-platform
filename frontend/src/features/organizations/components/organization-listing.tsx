import { getOrganizations } from '@/lib/actions/all-organization';

import { organizationsCache } from '@/lib/searchparams';
import { OrganizationsTable } from './organization-table';

export default async function OrganizationsPage() {
  // Get search params from cache
  const page = organizationsCache.get('page');
  const pageSize = organizationsCache.get('pageSize');
  const search = organizationsCache.get('search');
  const industry = organizationsCache.get('industry');
  const category = organizationsCache.get('category');
  const sortBy = organizationsCache.get('sortBy');
  const sortOrder = organizationsCache.get('sortOrder');
  const country = organizationsCache.get('country');

  // Fetch data with filters
  const filters = {
    page,
    pageSize,
    search,
    industry,
    category,
    sortBy,
    sortOrder,
    country
  };

  const data = await getOrganizations(filters);
  console.log('Organizations data:', data.data.data);
  const totalItems = data.data.pagination?.total || 0;
  const organizations = data.data.data || [];

  return (
    <OrganizationsTable data={organizations} totalItems={totalItems} />
  );
}
