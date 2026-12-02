import { getScreenings } from '@/lib/actions/screening';
import { ScreeningTable } from './screening-table';
import { ScreeningCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';

export default async function ScreeningListingPage() {
  // Get search params from cache
  const page = ScreeningCache.get('page') || 1;
  const pageSize = ScreeningCache.get('pageSize') || 10;
  const search = ScreeningCache.get('search') || undefined;
  const scheduledDateTimeFrom = ScreeningCache.get('scheduledDateTimeFrom') || undefined;
  const scheduledDateTimeTo = ScreeningCache.get('scheduledDateTimeTo') || undefined;
  const jobId = ScreeningCache.get('jobId') || undefined;
  const countryCode = ScreeningCache.get('countryCode') || undefined;
  const country = ScreeningCache.get('country') || undefined;
  const sortBy = ScreeningCache.get('sortBy') || undefined;
  const sortOrder = ScreeningCache.get('sortOrder') || undefined;
  const status = ScreeningCache.get('status') || undefined;
  const type = ScreeningCache.get('type') || undefined;

  // Fetch screenings data with filters
  const filters = {
    page: Math.max(1, page),
    pageSize: Math.min(100, Math.max(1, pageSize)),
    search: search?.trim(),
    scheduledDateTimeFrom,
    scheduledDateTimeTo,
    jobId,
    countryCode,
    country,
    sortBy,
    sortOrder: sortOrder as 'asc' | 'desc',
    status,
    type,
  };

  const result = await getScreenings(filters);
  console.log(result);
  // Extract data from the response
  const screenings = result?.data ?? [];
  const paginationData = result?.pagination ?? { total: 0, page: 1, pageSize: 10, totalPages: 0 };
  const totalScreenings = paginationData.total;

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
      <ScreeningTable
        data={screenings}
        totalItems={totalScreenings}
      />
    </Suspense>
  );


}