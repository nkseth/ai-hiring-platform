import PageContainer from '@/components/layout/page-container';

import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateJobDialog } from '@/features/jobs/components/create-job/create-job-dialog';
import JobListingPage from '@/features/jobs/components/job-listing';
import { jobsCache } from '@/lib/searchparams';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';
import type { SearchParams } from 'nuqs/server';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Jobs',
  description: 'Manage your job listings'
};

type PageProps = {
  searchParams: Promise<SearchParams>;
  params: Promise<{ locale: Locale }>;
};

export default async function Page(props: PageProps) {
  const [searchParams, resolvedParams] = await Promise.all([
    props.searchParams,
    props.params
  ]);
  const dictionary = await getDictionary(resolvedParams.locale);
  
  jobsCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.jobs.title}
            description={dictionary.jobs.manageJobListings}
          />
          <div className='flex gap-2'>
            <CreateJobDialog />
          </div>
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={5} rowCount={8} filterCount={2} />
          }
        >
          <JobListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
