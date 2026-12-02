import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateMaxEducationDialog } from '@/features/admin/admin-settings/max-educations/components/create-max-education-dialog';
import MaxEducationsListing from '@/features/admin/admin-settings/max-educations/components/max-educations-listing';
import { maxEducationsCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Max Educations',
  description: 'Manage maximum education levels'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function MaxEducationsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  maxEducationsCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Max Educations'
            description='Manage maximum education levels'
          />
          <CreateMaxEducationDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={4} rowCount={8} filterCount={2} />
          }
        >
          <MaxEducationsListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
