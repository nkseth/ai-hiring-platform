import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { getRazorpayPlans } from '@/lib/actions/admin/billing-gateway';
import { RazorpayPlansTable } from './razorpay-plan-table';

export default async function RazorpayPlansListingPage() {
  const response = await getRazorpayPlans();

  console.log(response);
  const razorpayData = response.data.razorpay.plans;
  const total = response.data.pagination?.total || razorpayData.length;

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
      <RazorpayPlansTable data={razorpayData} totalItems={total} />
    </Suspense>
  );
}
