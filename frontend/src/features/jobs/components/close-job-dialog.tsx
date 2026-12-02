'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { closeJob } from '@/lib/actions/job';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/components/providers/i18n-provider';



interface CloseJobDialogProps {
  isOpen: boolean;
  onClose: () => void;
  jobId: number;
  jobTitle: string;
  onSuccess?: () => void;
}

export function CloseJobDialog({
  isOpen,
  onClose,
  jobId,
  jobTitle,
  onSuccess
}: CloseJobDialogProps) {
  const { t } = useTranslation();
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const closeReasons = [
    t('jobs.closeReasons.positionFilled'),
    t('jobs.closeReasons.budgetConstraints'),
    t('jobs.closeReasons.changePriorities'),
    t('jobs.closeReasons.insufficientCandidates'),
    t('jobs.closeReasons.roleMerged'),
    t('jobs.closeReasons.notProceed'),
    t('jobs.closeReasons.other')
  ];

  const isOtherSelected = selectedReason === t('jobs.closeReasons.other');
  const finalReason = isOtherSelected ? customReason : selectedReason;

  const handleClose = async () => {
    if (!finalReason.trim()) {
      toast.error(t('jobs.provideReason'));
      return;
    }
    try {
      setLoading(true);
      await closeJob(jobId, finalReason);
      toast.success(t('jobs.jobClosedSuccess'));
      if (onSuccess) onSuccess();
      setSelectedReason('');
      setCustomReason('');
      onClose();
      // Refresh AFTER the server action completes so UI updates correctly [^1]
      router.refresh();
    } catch (error: any) {
      toast.error(error?.message || t('jobs.failedToCloseJob'));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setSelectedReason('');
    setCustomReason('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>{t('jobs.closeJob')}</DialogTitle>
          <DialogDescription>
            {t('jobs.closeJobConfirmation')} &quot;{jobTitle}&quot;? {t('jobs.closeJobCannotUndo')}
          </DialogDescription>
        </DialogHeader>
        <div className='grid gap-4 py-4'>
          <div className='grid gap-2'>
            <Label htmlFor='closeReason'>
              {t('jobs.reasonForClosing')} <span className='text-red-500'>*</span>
            </Label>
            <Select value={selectedReason} onValueChange={setSelectedReason}>
              <SelectTrigger>
                <SelectValue placeholder={t('jobs.selectReasonPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {closeReasons.map((reason) => (
                  <SelectItem key={reason} value={reason}>
                    {reason}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {isOtherSelected && (
            <div className='grid gap-2'>
              <Label htmlFor='customReason'>
                {t('jobs.pleaseSpecify')} <span className='text-red-500'>*</span>
              </Label>
              <Textarea
                id='customReason'
                placeholder={t('jobs.customReasonPlaceholder')}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                rows={4}
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={handleCancel} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button
            onClick={handleClose}
            disabled={loading || !finalReason.trim()}
          >
            {loading ? t('jobs.closing') : t('jobs.closeJob')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
