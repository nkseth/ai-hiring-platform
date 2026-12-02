import { getJob } from '@/lib/actions/job';
import { notFound } from 'next/navigation';
import { JobDraftEditor } from '@/features/jobs/components/draft/job-draft-editor';
import { PublishAction } from '@/features/jobs/components/draft/publish-action';
import PageContainer from '@/components/layout/page-container';
import { Separator } from '@/components/ui/separator';
import { LocaleLink } from '@/components/locale-link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

interface JobDraftPageProps {
  params: Promise<{
    jobId: string;
    locale: Locale;
  }>;
}

export default async function JobDraftPage({ params }: JobDraftPageProps) {
  const { jobId: jobIdParam, locale } = await params;
  const dict = await getDictionary(locale);
  const jobId = parseInt(jobIdParam);

  if (isNaN(jobId)) {
    notFound();
  }

  const response = await getJob(jobId);
  if (!response.success || !response.data) {
    notFound();
  }

  const job = response.data;

  // Only allow editing of draft jobs
  if (job.stage !== 'DRAFT') {
    notFound();
  }

  return (
    <PageContainer scrollable={true}>
      <div className='flex flex-1 flex-col space-y-6'>
        <div className='flex items-start justify-between gap-4'>
          <div className='flex items-center space-x-3 flex-1 min-w-0'>
            <LocaleLink href='/dashboard/jobs'>
              <Button variant='outline' size='sm' className='h-9 w-9 rounded-full p-0 flex items-center justify-center shrink-0'>
                <ArrowLeft className='h-4 w-4' />
              </Button>
            </LocaleLink>
            <div className='min-w-0 flex-1'>
              <div>
                <h1 className='text-2xl font-bold tracking-tight'>{job.title || dict.jobs.draftEditor.untitledDraft}</h1>
                <div className='flex items-center gap-2 mt-1'>
                  <span className='px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 rounded text-xs font-medium'>
                    {dict.jobs.draftEditor.draftModeLabel}
                  </span>
                  <span className='text-muted-foreground'>•</span>
                  <span className='text-sm text-muted-foreground'>{dict.jobs.draftEditor.jobIdLabel}: {job.uniqueId || job.id}</span>
                </div>
              </div>
            </div>
          </div>
          <div className='shrink-0'>
            <PublishAction jobId={jobId} job={job} />
          </div>
        </div>

        <Separator />

        <JobDraftEditor job={job} jobId={jobId} />
      </div>
    </PageContainer>
  );
}
