import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateOrganizationTypeDialog } from '@/features/admin/admin-settings/organization-types/components/create-organization-type-dialog';
import OrganizationTypesListing from '@/features/admin/admin-settings/organization-types/components/organization-type-listing';
import { organizationTypesCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Organization Industries',
  description: 'Manage organization Industries'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function OrganizationTypesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  organizationTypesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Organization Industries'
            description='Manage organization industries'
          />
          <CreateOrganizationTypeDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={4} rowCount={8} filterCount={2} />
          }
        >
          <OrganizationTypesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
