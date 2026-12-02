import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateJobTitleDialog } from '@/features/admin/admin-settings/job-titles/components/create-job-title-dialog';
import JobTitlesListing from '@/features/admin/admin-settings/job-titles/components/job-title-listing';

import { jobTitlesCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Job Titles',
  description: 'Manage job Titles'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function JobTitlesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  jobTitlesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title='Job Titles' description='Manage job types' />
          <CreateJobTitleDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={4} rowCount={8} filterCount={2} />
          }
        >
          <JobTitlesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
