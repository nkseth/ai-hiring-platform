import { getJobIndustries } from '@/lib/actions/admin/admin';
import { jobIndustriesCache } from '@/lib/searchparams';
import { columns } from './job-industries-table/columns';
import { JobIndustriesTable } from './job-industries-table';

export default async function JobIndustriesListing() {
  // Get search params from cache
  const page = jobIndustriesCache.get('page');
  const perPage = jobIndustriesCache.get('perPage');
  const search = jobIndustriesCache.get('search') ?? undefined;
  const name = jobIndustriesCache.get('name') ?? undefined;
  const isActive = jobIndustriesCache.get('isActive') ?? undefined;

  // Fetch data with filters
  const data = await getJobIndustries(
    page || 1,
    perPage || 10,
    search,
    name,
    isActive
  );

  const totalItems = data.pagination?.total || 0;
  const jobIndustries = data.data || [];

  return (
    <JobIndustriesTable
      data={jobIndustries}
      totalItems={totalItems}
      columns={columns}
    />
  );
}
