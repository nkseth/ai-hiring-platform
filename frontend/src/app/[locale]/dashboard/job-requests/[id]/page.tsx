import { getJobRequest } from '@/lib/actions/job-request';
import { notFound } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { JobRequestEditor } from '@/features/jobs/components/job-request/job-request-editor';
import { SubmitRequestAction } from '@/features/jobs/components/job-request/submit-request-action';
import { ReviewJobRequestAction } from '@/features/jobs/components/job-request/review-job-request-action';
import { StageType } from '@/types/job';
import { auth } from '@/auth';
import { PublishApprovedRequestButton } from '@/features/jobs/components/job-request/publish-approved-request-button';
import { ArrowLeft } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { getDictionary } from '@/i18n/get-dictionary';
import type { Locale } from '@/i18n/config';
import { getCurrentUserPermissions } from '@/lib/actions/rbac';


export const metadata = {
  title: 'Job Request Details',
  description: 'View and manage job request'
};

type PageProps = {
  params: Promise<{ id: string; locale: Locale }>;
};

// Helper function to get status badge variant based on stage
function getStageVariant(stage: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (stage) {
    case StageType.PUBLISHED:
      return 'default';
    case StageType.REQUEST_APPROVED:
      return 'default';
    case StageType.REQUEST_PENDING:
      return 'secondary';
    case StageType.REQUEST_REJECTED:
      return 'destructive';
    case StageType.CLOSED:
    case StageType.ARCHIVED:
      return 'destructive';
    case StageType.REQUEST_DRAFT:
    case StageType.DRAFT:
    default:
      return 'outline';
  }
}

// Helper function to format stage label for display
function formatStageLabel(stage: string): string {
  switch (stage) {
    case StageType.REQUEST_DRAFT:
      return 'Draft';
    case StageType.REQUEST_PENDING:
      return 'Awaiting Approval';
    case StageType.REQUEST_APPROVED:
      return 'Approved';
    case StageType.REQUEST_REJECTED:
      return 'Rejected';
    case StageType.PUBLISHED:
      return 'Published';
    case StageType.CLOSED:
      return 'Closed';
    case StageType.ARCHIVED:
      return 'Archived';
    default:
      return stage;
  }
}

export default async function JobRequestDetailPage(props: PageProps) {
  const params = await props.params;
  const jobRequestId = parseInt(params.id);
  const dictionary = await getDictionary(params.locale);

  if (isNaN(jobRequestId)) {
    notFound();
  }

  const session = await auth();
  
  // RBAC: check jobs write permission
  const permRes = await getCurrentUserPermissions();
  const isCreatorOrMaintainer = session?.user?.role === 'ADMIN' ||
    (permRes.success && Array.isArray(permRes.data) &&
      permRes.data.some((p: any) => p.service === 'jobs' && p.actions?.includes('write')));

  const result = await getJobRequest(jobRequestId);
 
  if (!result.success || !result.data) {
    notFound();
  }

  const jobRequest = result.data.data;

  // Use stage field instead of status
  const currentStage = jobRequest.stage as string;
  
  // Submit button: Regular users in DRAFT or REJECTED stage
  const canSubmit = 
    !isCreatorOrMaintainer && 
    (currentStage === StageType.REQUEST_DRAFT || currentStage === StageType.REQUEST_REJECTED);
  
  // Review button: Creators/Maintainers only in PENDING stage
  const canApproveReject = 
    isCreatorOrMaintainer && 
    currentStage === StageType.REQUEST_PENDING;
  
  // Publish button: Regular users in APPROVED stage
  const canPublish = 
    !isCreatorOrMaintainer && 
    currentStage === StageType.REQUEST_APPROVED;

  return (
    <PageContainer scrollable={true}>
      <div className='flex flex-1 flex-col space-y-6'>
        {/* Header */}
        <div className='flex items-start justify-between gap-4'>
          <div className='flex items-center space-x-3 flex-1 min-w-0'>
            <LocaleLink href='/dashboard/job-requests'>
              <Button variant='outline' size='sm' className='h-9 w-9 rounded-full p-0 flex items-center justify-center shrink-0'>
                <ArrowLeft className='h-4 w-4' />
              </Button>
            </LocaleLink>
            <div className='min-w-0 flex-1'>
              <div>
                <h1 className='text-2xl font-bold tracking-tight'>{jobRequest.title}</h1>
                <div className='flex items-center gap-2 mt-1'>
                  <Badge variant={getStageVariant(currentStage)}>
                    {formatStageLabel(currentStage)}
                  </Badge>
                  {jobRequest.requester && (
                    <>
                      <span className='text-muted-foreground'>•</span>
                      <span className='text-sm text-muted-foreground'>
                        {dictionary.jobs.jobRequests.requestedBy} {jobRequest.requester.firstName} {jobRequest.requester.lastName}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className='flex gap-2 shrink-0'>
            {/* Submit button - only for regular users in DRAFT or REJECTED status */}
            <SubmitRequestAction
              jobRequestId={jobRequest.id}
              canSubmit={canSubmit}
            />

            {/* Review button - only for creators/maintainers in PENDING status */}
            <ReviewJobRequestAction
              jobRequestId={jobRequest.id}
              canApproveReject={canApproveReject}
            />

            {/* Publish button - only for regular users in APPROVED status */}
            <PublishApprovedRequestButton
              jobRequestId={jobRequest.id}
              canPublish={canPublish}
            />
          </div>
        </div>

        <Separator />

        {/* Review Notes Section */}
        {(jobRequest.requestNote || jobRequest.reviewNote || jobRequest.rejectionReason) && (
          <div className='grid gap-4 md:grid-cols-2'>
            {jobRequest.requestNote && (
              <Card>
                <CardHeader>
                  <CardTitle className='text-base'>{dictionary.jobs.jobRequests.requestNote}</CardTitle>
                  <CardDescription>{dictionary.jobs.jobRequests.requestNoteDescription}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className='text-sm'>{jobRequest.requestNote}</p>
                </CardContent>
              </Card>
            )}

            {(jobRequest.reviewNote || jobRequest.rejectionReason) && (
              <Card>
                <CardHeader>
                  <CardTitle className='text-base'>{dictionary.jobs.jobRequests.reviewFeedback}</CardTitle>
                  <CardDescription>
                    {currentStage === StageType.REQUEST_APPROVED ? dictionary.jobs.jobRequests.approvalNote : dictionary.jobs.jobRequests.rejectionReason}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className='text-sm'>{jobRequest.rejectionReason || jobRequest.reviewNote}</p>
                  {jobRequest.reviewer && (
                    <p className='text-xs text-muted-foreground mt-2'>
                      {dictionary.jobs.jobRequests.reviewedBy} {jobRequest.reviewer.firstName} {jobRequest.reviewer.lastName}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Job Request Editor - role-based access controlled internally */}
        <JobRequestEditor
          jobRequest={jobRequest}
          jobRequestId={jobRequest.id}
        />
      </div>
    </PageContainer>
  );
}
