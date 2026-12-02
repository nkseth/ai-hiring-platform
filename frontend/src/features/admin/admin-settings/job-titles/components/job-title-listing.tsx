import { jobTitlesCache } from '@/lib/searchparams';
import { columns } from './job-title-table/columns';

import { getJobTitles } from '@/lib/actions/admin/job-title';
import { JobTitlesTable } from './job-title-table';

export default async function JobTitlesListing() {
  // Get search params from cache
  const search = jobTitlesCache.get('search') ?? undefined;
  const name = jobTitlesCache.get('name') ?? undefined;
  const isActive = jobTitlesCache.get('isActive') ?? undefined;

  // Fetch data with filters
  const data = await getJobTitles(search, name, isActive);

  // For APIs without pagination, we'll just use the array length

  const jobTitles = data.data || [];
  const totalItems = data.pagination?.total || 0;

  return (
    <JobTitlesTable
      data={jobTitles}
      totalItems={totalItems}
      columns={columns}
    />
  );
}
