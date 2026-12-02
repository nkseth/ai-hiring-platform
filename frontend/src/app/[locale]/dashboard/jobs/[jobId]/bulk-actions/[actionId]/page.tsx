import { getJob } from '@/lib/actions/job';
import { getBulkAction } from '@/lib/actions/bulk-operations';
import { notFound } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { LocaleLink } from '@/components/locale-link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { type Locale } from '@/i18n/config';
import { BulkActionDetail } from '@/features/bulk-actions/components/bulk-action-detail';
import { getDictionary } from '@/i18n/get-dictionary';

type PageProps = {
  params: Promise<{ jobId: string; actionId: string; locale: Locale }>;
};

export default async function BulkActionDetailPage(props: PageProps) {
  const params = await props.params;
  const dict = await getDictionary(params.locale);
  const jobId = Number.parseInt(params.jobId);
  const actionId = Number.parseInt(params.actionId);

  try {
    const [jobResult, actionResult] = await Promise.all([
      getJob(jobId),
      getBulkAction(actionId)
    ]);

    const job = jobResult.data;
    const bulkAction = actionResult.data;

    if (!job || !bulkAction) {
      notFound();
    }

    return (
      <PageContainer scrollable>
        <div className='flex flex-1 flex-col space-y-4'>
          <div className='flex items-start justify-between'>
            <div className='flex items-center space-x-2'>
              <LocaleLink href={`/dashboard/jobs/${jobId}/bulk-actions`}>
                <Button
                  variant='outline'
                  size='sm'
                  className='flex h-8 w-8 items-center justify-center rounded-full p-0'
                >
                  <ArrowLeft className='h-4 w-4' />
                </Button>
              </LocaleLink>
              <Heading
                title={bulkAction.name}
                description={`${dict.bulkActions.details.jobInfo} ${job.title} • ID: ${bulkAction.id}`}
              />
            </div>
          </div>
          <Separator />
          <BulkActionDetail bulkAction={bulkAction} jobTitle={job.title} />
        </div>
      </PageContainer>
    );
  } catch (error) {
    notFound();
  }
}
