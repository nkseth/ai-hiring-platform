import { hiringFlowCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { HiringFlowTable } from './hiring-flow-table';
import { getHiringFlow } from '@/lib/actions/hiring-flow';
import { columns } from './hiring-flow-table/columns';

export default async function HiringFlowListing() {
  const page = hiringFlowCache.get('page') || 1;
  const pageSize = hiringFlowCache.get('pageSize') || 10;
  const search = hiringFlowCache.get('search') || undefined;
  const sortBy = hiringFlowCache.get('sortBy') || undefined;
  const sortOrder = hiringFlowCache.get('sortOrder') || undefined;

  const data = await getHiringFlow(page, pageSize, search, sortBy, sortOrder);

  // Validate response data
  const totalflow = data?.pagination?.total ?? 0;
  const hiringFlow = data?.data ?? [];

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={6} rowCount={10} />}>
      <HiringFlowTable
        data={hiringFlow}
        totalItems={totalflow}
        columns={columns}
        loading={false}
        error={null}
      />
    </Suspense>
  );
}
