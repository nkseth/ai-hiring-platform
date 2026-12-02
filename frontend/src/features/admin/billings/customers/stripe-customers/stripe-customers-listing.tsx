import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { getStripeCustomers } from '@/lib/actions/admin/billing-gateway';
import { StripeCostomersTable } from './stripe-customers-table';

export default async function StripeCostomersListingPage() {
  const response = await getStripeCustomers();

  const stripeData = response.data.stripe;
  const total = response.data.stripe?.length;

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
      <StripeCostomersTable data={stripeData} totalItems={total} />
    </Suspense>
  );
}
