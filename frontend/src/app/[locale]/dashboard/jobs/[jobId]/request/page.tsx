import { getJob } from '@/lib/actions/job';
import { notFound } from 'next/navigation';
import { JobRequestEditor } from '@/features/jobs/components/job-request/job-request-editor';
import { SubmitRequestAction } from '@/features/jobs/components/job-request/submit-request-action';
import { PublishApprovedRequestButton } from '@/features/jobs/components/job-request/publish-approved-request-button';
import PageContainer from '@/components/layout/page-container';
import { Separator } from '@/components/ui/separator';
import { LocaleLink } from '@/components/locale-link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';
import { Badge } from '@/components/ui/badge';
import { auth } from '@/auth';
import { StageType } from '@/types/job';
import { getCurrentUserPermissions } from '@/lib/actions/rbac';

interface JobRequestPageProps {
  params: Promise<{
    jobId: string;
    locale: Locale;
  }>;
}

export default async function JobRequestPage({ params }: JobRequestPageProps) {
  const { jobId: jobIdParam, locale } = await params;
  const jobId = parseInt(jobIdParam);
  const dictionary = await getDictionary(locale);

  if (isNaN(jobId)) {
    notFound();
  }

  const session = await auth();

  // RBAC: check jobs write permission
  const permRes = await getCurrentUserPermissions();
  const isCreatorOrMaintainer = session?.user?.role === 'ADMIN' ||
    (permRes.success && Array.isArray(permRes.data) &&
      permRes.data.some((p: any) => p.service === 'jobs' && p.actions?.includes('write')));

  const response = await getJob(jobId);
  if (!response.success || !response.data) {
    notFound();
  }

  const job = response.data;

  // Get status label and variant
  const getStatusInfo = (stage: StageType) => {
    switch (stage) {
      case StageType.REQUEST_DRAFT:
        return { label: 'Approval Draft', variant: 'outline' as const };
      case StageType.REQUEST_PENDING:
        return { label: 'Awaiting Approval', variant: 'secondary' as const };
      case StageType.REQUEST_APPROVED:
        return { label: 'Approved', variant: 'default' as const };
      case StageType.REQUEST_REJECTED:
        return { label: 'Rejected', variant: 'destructive' as const };
      default:
        return { label: stage, variant: 'outline' as const };
    }
  };

  const statusInfo = getStatusInfo(job.stage as StageType);

  // Submit button: Users in DRAFT or REJECTED stage
  const canSubmit =
    (job.stage === StageType.REQUEST_DRAFT || job.stage === StageType.REQUEST_REJECTED);

  // Publish button: Users in APPROVED stage
  const canPublish =
    job.stage === StageType.REQUEST_APPROVED;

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
                <h1 className='text-2xl font-bold tracking-tight'>{job.title || dictionary.jobs.draftEditor.untitledDraft}</h1>
                <div className='flex items-center gap-2 mt-1'>
                  <Badge variant={statusInfo.variant}>
                    {statusInfo.label}
                  </Badge>
                  <span className='text-muted-foreground'>•</span>
                  <span className='text-sm text-muted-foreground'>{dictionary.jobs.draftEditor.jobIdLabel}: {job.uniqueId || job.id}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Submit button - only for regular users in DRAFT or REJECTED status */}
          <SubmitRequestAction
            jobRequestId={jobId}
            canSubmit={canSubmit}
          />

          {/* Publish button - only for regular users in APPROVED status */}
          <PublishApprovedRequestButton
            jobRequestId={jobId}
            canPublish={canPublish}
          />
        </div>

        <Separator />

        {/* Job Request Editor - convert job to jobRequest format */}
        <JobRequestEditor
          jobRequest={{
            ...job,
            status: job.stage,
            requestNote: job.closeReason,
          }}
          jobRequestId={jobId}
        />
      </div>
    </PageContainer>
  );
}
