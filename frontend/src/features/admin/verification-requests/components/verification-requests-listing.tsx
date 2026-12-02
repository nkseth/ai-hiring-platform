import { getVerificationRequests } from '@/lib/actions/admin/verification-request';
import { VerificationRequestsTable } from './verification-requests-table';
import { columns } from './verification-requests-table/columns';
import { VerificationRequestCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

export default async function VerificationRequestsListingPage() {
  try {
    // Get search params from cache with error handling
    const page = VerificationRequestCache.get('page') || 1;
    const search = VerificationRequestCache.get('search') || undefined;
    const pageLimit = VerificationRequestCache.get('pageSize') || 10;
    const status = VerificationRequestCache.get('status') || undefined;
    const category = VerificationRequestCache.get('category') || undefined;
    const industry = VerificationRequestCache.get('industry') || undefined;
    const countryCode =
      VerificationRequestCache.get('countryCode') || undefined;
    const sortBy = VerificationRequestCache.get('sortBy') || undefined;
    const sortOrder = VerificationRequestCache.get('sortOrder') || undefined;

    const filters = {
      page: Math.max(1, page),
      pageSize: Math.min(100, Math.max(1, pageLimit)),
      search: search?.trim(),
      status,
      category,
      industry,
      countryCode,
      sortBy,
      sortOrder
    };

    console.log('Filters being sent:', filters);

    const data = await getVerificationRequests(filters);

    // Handle API errors
    if (data.error) {
      throw new Error(data.error);
    }

    const totalRequests = data.total || 0;
    const verificationRequests = data.verificationRequests || [];
    const pagination = data.pagination || null;

    return (
      <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
        <VerificationRequestsTable
          data={verificationRequests}
          totalItems={totalRequests}
        />
      </Suspense>
    );
  } catch (error) {
    console.error('Error in VerificationRequestsListingPage:', error);
    return (
      <Alert variant='destructive'>
        <AlertTriangle className='h-4 w-4' />
        <AlertDescription>
          Failed to load verification requests. Please try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }
}
