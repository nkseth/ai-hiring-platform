'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Rocket, Loader2, BadgeCheck, Lightbulb } from 'lucide-react';
import { publishJobRequest } from '@/lib/actions/job-request';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/components/providers/i18n-provider';

interface PublishApprovedRequestButtonProps {
  jobRequestId: number;
  canPublish: boolean;
  onSave?: () => Promise<unknown>;
}

export function PublishApprovedRequestButton({
  jobRequestId,
  canPublish,
  onSave
}: PublishApprovedRequestButtonProps) {
  const { t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const router = useRouter();

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      const result = await publishJobRequest(jobRequestId);
      if (result.success) {
        toast.success(t('jobs.jobRequests.publishAction.publishSuccess'));
        setIsDialogOpen(false);
        // Redirect to the published job
        if (result.data?.publishedJobId) {
          router.push(`/dashboard/jobs/${result.data.publishedJobId}`);
        } else {
          router.push('/dashboard/jobs');
        }
      } else {
        toast.error(result.error || t('jobs.jobRequests.publishAction.publishFailed'));
      }
    } catch (error) {
      toast.error(t('jobs.jobRequests.publishAction.publishFailed'));
    } finally {
      setIsPublishing(false);
    }
  };

  if (!canPublish) {
    return null;
  }

  return (
    <>
      <Button
        type='button'
        onClick={async () => { await onSave?.(); setIsDialogOpen(true); }}
        disabled={isPublishing}
        size='lg'
        className='font-medium'
      >
        <Rocket className='mr-2 h-4 w-4' />
        {t('jobs.jobRequests.publishAction.publishJob')}
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className='sm:max-w-[500px]'>
          <DialogHeader>
            <DialogTitle>{t('jobs.jobRequests.publishAction.dialogTitle')}</DialogTitle>
            <DialogDescription>
              {t('jobs.jobRequests.publishAction.dialogDescription')}
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-4 py-4'>
            <div className='flex gap-3'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40'>
                <BadgeCheck className='h-5 w-5 text-emerald-600 dark:text-emerald-400' />
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>
                  {t('jobs.jobRequests.publishAction.approvedDescription')}
                </p>
              </div>
            </div>

            <div className='flex gap-3'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40'>
                <Lightbulb className='h-5 w-5 text-amber-600 dark:text-amber-400' />
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>
                  {t('jobs.jobRequests.publishAction.noteDescription')}
                </p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => setIsDialogOpen(false)}
              disabled={isPublishing}
            >
              {t('jobs.jobRequests.publishAction.cancel')}
            </Button>
            <Button
              type='button'
              onClick={handlePublish}
              disabled={isPublishing}
            >
              {isPublishing ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {t('jobs.jobRequests.publishAction.publishing')}
                </>
              ) : (
                <>
                  <Rocket className='mr-2 h-4 w-4' />
                  {t('jobs.jobRequests.publishAction.publishNow')}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
