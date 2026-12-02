import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { getStripePlans } from '@/lib/actions/admin/billing-gateway';
import { StripePlansTable } from './stripe-plan-table';

export default async function StripePlansListingPage() {
  const response = await getStripePlans();

  const stripeData = response.data.stripe.plans;
  const total = response.data.pagination?.total || stripeData.length;

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
      <StripePlansTable data={stripeData} totalItems={total} />
    </Suspense>
  );
}
