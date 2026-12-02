import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateJobIndustryDialog } from '@/features/admin/admin-settings/job-industries/components/create-job-industry-dialog';
import JobIndustriesListing from '@/features/admin/admin-settings/job-industries/components/job-industries-listing';

import { jobIndustriesCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Job Industries',
  description: 'Manage job industries'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function JobIndustriesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  jobIndustriesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title='Job Industries' description='Manage job industries' />
          <CreateJobIndustryDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={5} rowCount={8} filterCount={2} />
          }
        >
          <JobIndustriesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
