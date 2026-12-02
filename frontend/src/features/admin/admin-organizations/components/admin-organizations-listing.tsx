import { getOrganizations } from '@/lib/actions/admin/admin-organization';
import { OrganizationsTable } from './admin-organizations-table';
import { columns } from './admin-organizations-table/columns';
import { adminOrganizationsCache } from '@/lib/searchparams';

export default async function OrganizationsListing() {
  // Get search params from cache
  const page = adminOrganizationsCache.get('page');
  const pageSize = adminOrganizationsCache.get('pageSize');
  const search = adminOrganizationsCache.get('search');
  const industry = adminOrganizationsCache.get('industry');
  const category = adminOrganizationsCache.get('category');
  const sortBy = adminOrganizationsCache.get('sortBy');
  const sortOrder = adminOrganizationsCache.get('sortOrder');
  const country = adminOrganizationsCache.get('country');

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
  const totalItems = data.pagination.total || 0;
  const organizations = data.data || [];

  return <OrganizationsTable data={organizations} totalItems={totalItems} />;
}
