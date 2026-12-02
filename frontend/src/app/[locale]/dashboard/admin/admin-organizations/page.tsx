import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import OrganizationsListing from '@/features/admin/admin-organizations/components/admin-organizations-listing';
import { CreateOrganizationMultiStepDialog } from '@/features/admin/admin-organizations/components/create-admin-organization-multistep-dialog';

import { adminOrganizationsCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: All Organizations',
  description: 'Manage organizations'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function OrganizationsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  adminOrganizationsCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='All Organizations'
            description='Manage organizations and their details'
          />
          <CreateOrganizationMultiStepDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={3} />
          }
        >
          <OrganizationsListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
