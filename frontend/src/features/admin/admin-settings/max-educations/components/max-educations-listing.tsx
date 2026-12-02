import { getMaxEducations } from '@/lib/actions/admin/admin';
import { maxEducationsCache } from '@/lib/searchparams';
import { columns } from './max-educations-table/columns';
import { MaxEducationsTable } from './max-educations-table';

export default async function MaxEducationsListing() {
  // Get search params from cache
  const search = maxEducationsCache.get('search') ?? undefined;
  const name = maxEducationsCache.get('name') ?? undefined;
  const isActive = maxEducationsCache.get('isActive') ?? undefined;

  // Fetch data with filters
  const data = await getMaxEducations(search, name, isActive);

  // For APIs without pagination, we'll just use the array length
  const maxEducations = data.data || [];
  const totalItems = data.pagination?.total || 0;

  return (
    <MaxEducationsTable
      data={maxEducations}
      totalItems={totalItems}
      columns={columns}
    />
  );
}
