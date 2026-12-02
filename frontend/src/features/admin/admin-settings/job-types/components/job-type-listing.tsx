import { getJobTypes } from '@/lib/actions/admin/admin';
import { jobTypesCache } from '@/lib/searchparams';
import { columns } from './job-type-table/columns';
import { JobTypesTable } from './job-type-table';

export default async function JobTypesListing() {
  // Get search params from cache
  const search = jobTypesCache.get('search') ?? undefined;
  const name = jobTypesCache.get('name') ?? undefined;
  const isActive = jobTypesCache.get('isActive') ?? undefined;

  // Fetch data with filters
  const data = await getJobTypes(search, name, isActive);

  // For APIs without pagination, we'll just use the array length

  const jobTypes = data.data || [];
  const totalItems = data.pagination?.total || 0;

  return (
    <JobTypesTable data={jobTypes} totalItems={totalItems} columns={columns} />
  );
}
