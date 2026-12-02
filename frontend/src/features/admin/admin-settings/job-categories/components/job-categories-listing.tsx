import { getJobCategories } from '@/lib/actions/admin/admin';
import { jobCategoriesCache } from '@/lib/searchparams';
import { JobCategoriesTable } from './job-category-table';
import { columns } from './job-category-table/columns';

export default async function JobCategoriesListing() {
  // Get search params from cache
  const page = jobCategoriesCache.get('page') || 1;
  const perPage = jobCategoriesCache.get('perPage') || 10;
  const search = jobCategoriesCache.get('search');
  const name = jobCategoriesCache.get('name');
  const isActive = jobCategoriesCache.get('isActive') ?? undefined;

  const data = await getJobCategories(
    Number(page),
    Number(perPage),
    search as string,
    name as string,
    isActive
  );

  const totalItems = data.pagination?.total || 0;
  const jobCategories = data.data || [];

  return (
    <JobCategoriesTable
      data={jobCategories}
      totalItems={totalItems}
      columns={columns}
    />
  );
}
