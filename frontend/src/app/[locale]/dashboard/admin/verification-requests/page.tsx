import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import VerificationRequestsListingPage from '@/features/admin/verification-requests/components/verification-requests-listing';

import { VerificationRequestCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Verification Requests',
  description: 'Manage verification requests'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function VerificationRequestPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  VerificationRequestCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Verification Requests'
            description='Manage verification requests'
          />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={3} />
          }
        >
          <VerificationRequestsListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
