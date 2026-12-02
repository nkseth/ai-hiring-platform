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
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Send, Loader2, TriangleAlert, Lightbulb } from 'lucide-react';
import { submitJobRequest, getJobRequestStatus } from '@/lib/actions/job-request';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/components/providers/i18n-provider';

interface SubmitRequestActionProps {
  jobRequestId: number;
  canSubmit: boolean;
  onSave?: () => Promise<unknown>;
}

export function SubmitRequestAction({ jobRequestId, canSubmit, onSave }: SubmitRequestActionProps) {
  const { t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [requestNote, setRequestNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const router = useRouter();

  const handleCheckValidation = async () => {
    try {
      const result = await getJobRequestStatus(jobRequestId);
      console.log(result)
      if (result.success && result.data) {
        const errors: string[] = [];

        if (errors.length > 0) {
          setValidationErrors(errors);
          toast.error(t('jobs.jobRequests.submitAction.validationFailed'));
          return false;
        }

        setValidationErrors([]);
        return true;
      }
      return false;
    } catch (error) {
      toast.error(t('jobs.jobRequests.submitAction.validationFailed'));
      return false;
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const result = await submitJobRequest(jobRequestId, requestNote);
      console.log(result)
      // Check if there's an error in the response
      if (result.error) {
        toast.error(result.message || t('jobs.jobRequests.submitAction.submitFailed'));
      } else {
        toast.success(t('jobs.jobRequests.submitAction.submitSuccess'));
        setIsDialogOpen(false);
        router.push('/dashboard/jobs');
      }
    } catch (error) {
      toast.error(t('jobs.jobRequests.submitAction.submitFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDialog = async () => {
    await onSave?.();
    const isValid = await handleCheckValidation();
    if (isValid) {
      setIsDialogOpen(true);
    }
  };

  if (!canSubmit) {
    return null;
  }

  return (
    <>
      <Button
        type='button'
        onClick={handleOpenDialog}
        disabled={isSubmitting}
        size='lg'
        className='font-medium'
      >
        <Send className='mr-2 h-4 w-4' />
        {t('jobs.jobRequests.submitAction.submitForReview')}
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className='sm:max-w-[500px]'>
          <DialogHeader>
            <DialogTitle>{t('jobs.jobRequests.submitAction.dialogTitle')}</DialogTitle>
            <DialogDescription>
              {t('jobs.jobRequests.submitAction.dialogDescription')}
            </DialogDescription>
          </DialogHeader>

          {validationErrors.length > 0 && (
            <div className='flex gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3'>
              <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-destructive/10'>
                <TriangleAlert className='h-4 w-4 text-destructive' />
              </div>
              <div className='space-y-1'>
                <p className='text-sm font-medium text-destructive'>
                  {t('jobs.jobRequests.submitAction.validationTitle')}
                </p>
                <ul className='list-inside list-disc space-y-0.5 text-sm text-muted-foreground'>
                  {validationErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className='space-y-4 py-2'>
            <div className='space-y-2'>
              <Label htmlFor='requestNote' className='text-sm font-medium'>
                {t('jobs.jobRequests.submitAction.requestNoteLabel')}{' '}
                <span className='text-xs text-muted-foreground'>({t('jobs.jobRequests.submitAction.requestNoteOptional')})</span>
              </Label>
              <Textarea
                id='requestNote'
                placeholder={t('jobs.jobRequests.submitAction.requestNotePlaceholder')}
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                rows={3}
                disabled={isSubmitting}
                className='resize-none'
              />
            </div>

            <div className='flex gap-3'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40'>
                <Lightbulb className='h-5 w-5 text-amber-600 dark:text-amber-400' />
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>
                  {t('jobs.jobRequests.submitAction.noteDescription')}
                </p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => setIsDialogOpen(false)}
              disabled={isSubmitting}
            >
              {t('jobs.jobRequests.submitAction.cancel')}
            </Button>
            <Button
              type='button'
              onClick={handleSubmit}
              disabled={isSubmitting || validationErrors.length > 0}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {t('jobs.jobRequests.submitAction.submitting')}
                </>
              ) : (
                <>
                  <Send className='mr-2 h-4 w-4' />
                  {t('jobs.jobRequests.submitAction.submitRequest')}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
