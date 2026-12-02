import { getJob } from '@/lib/actions/job';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { LocaleLink } from '@/components/locale-link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { type Locale } from '@/i18n/config';
import { bulkActionsCache } from '@/lib/searchparams';
import type { SearchParams } from 'nuqs/server';
import { BulkActionsListing } from '@/features/bulk-actions/components/bulk-actions-listing';
import { getDictionary } from '@/i18n/get-dictionary';

type PageProps = {
  params: Promise<{ jobId: string; locale: Locale }>;
  searchParams: Promise<SearchParams>;
};

export default async function BulkActionsPage(props: PageProps) {
  const [params, searchParams] = await Promise.all([
    props.params,
    props.searchParams
  ]);

  const dict = await getDictionary(params.locale);
  const jobId = Number.parseInt(params.jobId);
  bulkActionsCache.parse(searchParams);

  try {
    const result = await getJob(jobId);
    const job = result.data;
    if (!job) {
      notFound();
    }

    return (
      <PageContainer scrollable={false}>
        <div className='flex flex-1 flex-col space-y-4'>
          <div className='flex items-start justify-between'>
            <div className='flex items-center space-x-2'>
              <LocaleLink href={`/dashboard/jobs/${jobId}`}>
                <Button
                  variant='outline'
                  size='sm'
                  className='flex h-8 w-8 items-center justify-center rounded-full p-0'
                >
                  <ArrowLeft className='h-4 w-4' />
                </Button>
              </LocaleLink>
              <Heading
                title={dict.bulkActions.title}
                description={`${dict.bulkActions.jobDescription} ${job.title}`}
              />
            </div>
          </div>
          <Separator />
          <Suspense
            fallback={
              <DataTableSkeleton columnCount={6} rowCount={8} filterCount={2} />
            }
          >
            <BulkActionsListing jobId={jobId} />
          </Suspense>
        </div>
      </PageContainer>
    );
  } catch (error) {
    notFound();
  }
}
