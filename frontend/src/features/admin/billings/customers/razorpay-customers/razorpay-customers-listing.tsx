import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { getRazorpayCustomers } from '@/lib/actions/admin/billing-gateway';
import { RazorpayCostomersTable } from './razorpay-customers-table';

export default async function RazorpayCustomersListingPage() {
  const response = await getRazorpayCustomers();

  console.log(response);
  const razorpayData = response.data.razorpay;
  const total = response.data.razorpay?.length;

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
      <RazorpayCostomersTable data={razorpayData} totalItems={total} />
    </Suspense>
  );
}
