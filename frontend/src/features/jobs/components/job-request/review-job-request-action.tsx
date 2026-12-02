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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { CheckCircle, XCircle, Loader2, ClipboardCheck, TriangleAlert } from 'lucide-react';
import { reviewJobRequest } from '@/lib/actions/job-request';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/components/providers/i18n-provider';

interface ReviewJobRequestActionProps {
  jobRequestId: number;
  canApproveReject: boolean;
  onSave?: () => Promise<unknown>;
}

type ReviewAction = 'approve' | 'reject' | null;

export function ReviewJobRequestAction({
  jobRequestId,
  canApproveReject,
  onSave
}: ReviewJobRequestActionProps) {
  const { t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<ReviewAction>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async () => {
    if (!selectedAction) {
      toast.error(t('jobs.jobRequests.reviewAction.selectAction'));
      return;
    }

    if (selectedAction === 'reject' && !reviewNote.trim()) {
      toast.error(t('jobs.jobRequests.reviewAction.provideRejectionReason'));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await reviewJobRequest(jobRequestId, {
        action: selectedAction,
        reviewNote: reviewNote.trim() || undefined
      });

      if (result.success) {
        toast.success(
          selectedAction === 'approve'
            ? t('jobs.jobRequests.reviewAction.approveSuccess')
            : t('jobs.jobRequests.reviewAction.rejectSuccess')
        );
        setIsDialogOpen(false);
        setSelectedAction(null);
        setReviewNote('');
        router.push('/dashboard/job-requests');
      } else {
        const failedMessage = selectedAction === 'approve'
          ? 'Failed to approve job request'
          : 'Failed to reject job request';
        toast.error(result.error || failedMessage);
      }
    } catch (error) {
      const failedMessage = selectedAction === 'approve'
        ? 'Failed to approve job request'
        : 'Failed to reject job request';
      toast.error(failedMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDialogClose = (open: boolean) => {
    if (!isSubmitting) {
      setIsDialogOpen(open);
      if (!open) {
        // Reset form when closing
        setSelectedAction(null);
        setReviewNote('');
      }
    }
  };

  if (!canApproveReject) {
    return null;
  }

  return (
    <>
      <Button
        type='button'
        onClick={async () => { await onSave?.(); setIsDialogOpen(true); }}
        disabled={isSubmitting}
        size='lg'
        className='font-medium'
      >
        <ClipboardCheck className='mr-2 h-4 w-4' />
        {t('jobs.jobRequests.reviewAction.reviewRequest')}
      </Button>

      {/* Review Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
        <DialogContent className='sm:max-w-[550px]'>
          <DialogHeader>
            <DialogTitle>{t('jobs.jobRequests.reviewAction.dialogTitle')}</DialogTitle>
            <DialogDescription>
              {t('jobs.jobRequests.reviewAction.dialogDescription')}
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-6 py-4'>
            {/* Action Selection */}
            <div className='space-y-3'>
              <Label className='text-sm font-medium'>
                {t('jobs.jobRequests.reviewAction.reviewDecision')} <span className='text-destructive'>*</span>
              </Label>
              <RadioGroup
                value={selectedAction || ''}
                onValueChange={(value) => setSelectedAction(value as ReviewAction)}
                disabled={isSubmitting}
                className='grid gap-3 sm:grid-cols-2'
              >
                {/* Approve Option */}
                <label
                  className={`relative flex cursor-pointer flex-col rounded-lg border p-4 transition-all hover:bg-accent/50 ${selectedAction === 'approve'
                    ? 'border-green-500 bg-green-50 ring-1 ring-green-500 dark:bg-green-950/30'
                    : 'border-border'
                    } ${isSubmitting ? 'pointer-events-none opacity-60' : ''}`}
                >
                  <RadioGroupItem value='approve' id='approve' className='sr-only' />
                  <div className='flex items-center gap-2'>
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${selectedAction === 'approve' ? 'bg-green-100 dark:bg-green-900' : 'bg-muted'}`}>
                      <CheckCircle className={`h-4 w-4 ${selectedAction === 'approve' ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`} />
                    </div>
                    <span className='font-medium'>{t('jobs.jobRequests.reviewAction.approve')}</span>
                  </div>
                  <p className='mt-2 text-xs text-muted-foreground'>
                    {t('jobs.jobRequests.reviewAction.approveDescription')}
                  </p>
                </label>

                {/* Reject Option */}
                <label
                  className={`relative flex cursor-pointer flex-col rounded-lg border p-4 transition-all hover:bg-accent/50 ${selectedAction === 'reject'
                    ? 'border-destructive bg-destructive/5 ring-1 ring-destructive'
                    : 'border-border'
                    } ${isSubmitting ? 'pointer-events-none opacity-60' : ''}`}
                >
                  <RadioGroupItem value='reject' id='reject' className='sr-only' />
                  <div className='flex items-center gap-2'>
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${selectedAction === 'reject' ? 'bg-destructive/10' : 'bg-muted'}`}>
                      <XCircle className={`h-4 w-4 ${selectedAction === 'reject' ? 'text-destructive' : 'text-muted-foreground'}`} />
                    </div>
                    <span className='font-medium'>{t('jobs.jobRequests.reviewAction.reject')}</span>
                  </div>
                  <p className='mt-2 text-xs text-muted-foreground'>
                    {t('jobs.jobRequests.reviewAction.rejectDescription')}
                  </p>
                </label>
              </RadioGroup>
            </div>

            {/* Review Note */}
            <div className='space-y-2'>
              <Label htmlFor='reviewNote' className='text-sm font-medium'>
                {t('jobs.jobRequests.reviewAction.reviewNoteLabel')}{' '}
                <span className={`text-xs ${selectedAction === 'reject' ? 'text-destructive' : 'text-muted-foreground'}`}>
                  ({selectedAction === 'reject' ? t('jobs.jobRequests.reviewAction.reviewNoteRequired') : t('jobs.jobRequests.reviewAction.reviewNoteOptional')})
                </span>
              </Label>
              <Textarea
                id='reviewNote'
                placeholder={
                  selectedAction === 'reject'
                    ? t('jobs.jobRequests.reviewAction.rejectionNotePlaceholder')
                    : t('jobs.jobRequests.reviewAction.reviewNotePlaceholder')
                }
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                rows={3}
                disabled={isSubmitting}
                className={`resize-none ${selectedAction === 'reject' && !reviewNote.trim() ? 'border-destructive focus-visible:ring-destructive/20' : ''}`}
              />
              {selectedAction === 'reject' && !reviewNote.trim() && (
                <div className='flex items-center gap-2 text-destructive'>
                  <TriangleAlert className='h-3.5 w-3.5' />
                  <span className='text-xs'>{t('jobs.jobRequests.reviewAction.rejectionReasonRequired')}</span>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => handleDialogClose(false)}
              disabled={isSubmitting}
            >
              {t('jobs.jobRequests.reviewAction.cancel')}
            </Button>
            <Button
              type='button'
              onClick={handleSubmit}
              disabled={isSubmitting || !selectedAction || (selectedAction === 'reject' && !reviewNote.trim())}
              variant={selectedAction === 'reject' ? 'destructive' : 'default'}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {selectedAction === 'approve' ? t('jobs.jobRequests.reviewAction.approving') : t('jobs.jobRequests.reviewAction.rejecting')}
                </>
              ) : (
                <>
                  {selectedAction === 'approve' ? (
                    <>
                      <CheckCircle className='mr-2 h-4 w-4' />
                      {t('jobs.jobRequests.reviewAction.approveRequest')}
                    </>
                  ) : selectedAction === 'reject' ? (
                    <>
                      <XCircle className='mr-2 h-4 w-4' />
                      {t('jobs.jobRequests.reviewAction.rejectRequest')}
                    </>
                  ) : (
                    t('jobs.jobRequests.reviewAction.submitReview')
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
