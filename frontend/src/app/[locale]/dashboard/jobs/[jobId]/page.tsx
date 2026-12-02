import { getJob } from '@/lib/actions/job';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import CandidatesListing from '@/features/candidates/components/candidates-listing';
import { LocaleLink } from '@/components/locale-link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { getCandidateStats } from '@/lib/actions/candidate';
import { JobDetailsDialog } from '@/features/candidates/components/jobs-detail-dialog';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';
import { StackIcon } from '@radix-ui/react-icons';

export const metadata = {
  title: 'Job Candidates',
  description: 'Manage job candidates and applications'
};

type PageProps = {
  params: Promise<{ jobId: string; locale: Locale }>;
};

export default async function JobCandidatesPage(props: PageProps) {
  const params = await props.params;
  const jobId = Number.parseInt(params.jobId);
  const dictionary = await getDictionary(params.locale);

  try {
    const result = await getJob(jobId);
    const job = result.data
    const candidateStats: any = await getCandidateStats(jobId);
    if (!job) {
      notFound();
    }
    if (!candidateStats || candidateStats.error) {
      notFound();
    }
    return (
      <PageContainer scrollable={false}>
        <div className='flex flex-1 flex-col space-y-4'>
          <div className='flex items-start justify-between'>
            <div className='flex items-center space-x-2'>
              <LocaleLink href='/dashboard/jobs'>
                <Button variant='outline' size='sm' className='w-8 h-8 rounded-full p-0 flex items-center justify-center'>
                  <ArrowLeft className='h-4 w-4' />
                </Button>
              </LocaleLink>
              <Heading
                title={job.title}
                description={dictionary.jobs.candidates.manageCandidates.replace('{{position}}', job.title)}
              />
            </div>
            <div className='flex items-center space-x-2 mt-2'>
              <LocaleLink href={`/dashboard/jobs/${jobId}/bulk-actions`}>
                <Button variant='outline' size='sm' className=''>
                  <StackIcon className='h-4 w-4' />
                  <span>{dictionary.bulkActions.history}</span>
                </Button>
              </LocaleLink>
              <JobDetailsDialog job={job} />
            </div>
          </div>

          <Separator />
          <Suspense
            fallback={<DataTableSkeleton columnCount={8} rowCount={10} />}
          >
            <CandidatesListing jobId={jobId.toString()} />
          </Suspense>
        </div>
      </PageContainer>
    );
  } catch (error) {
    notFound();
  }
}
