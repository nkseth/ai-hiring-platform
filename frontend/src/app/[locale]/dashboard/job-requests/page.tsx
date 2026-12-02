import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import JobRequestListingPage from '@/features/jobs/components/job-request-listing';
import { jobRequestsCache } from '@/lib/searchparams';
import { type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';
import type { SearchParams } from 'nuqs/server';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Job Requests',
  description: 'Manage job requests and approvals'
};

type PageProps = {
  searchParams: Promise<SearchParams>;
  params: Promise<{ locale: Locale }>;
};

export default async function Page(props: PageProps) {
  const [searchParams, params] = await Promise.all([
    props.searchParams,
    props.params
  ]);
  
  const dictionary = await getDictionary(params.locale);
  jobRequestsCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.jobs.jobRequests.title}
            description={dictionary.jobs.jobRequests.description}
          />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={2} />
          }
        >
          <JobRequestListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
