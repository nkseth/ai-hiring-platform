'use client';

import { useTranslation } from '@/components/providers/i18n-provider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import type { Candidate } from '@/types/candidate';

interface JobFitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
}

export function JobFitDialog({
  open,
  onOpenChange,
  candidate
}: JobFitDialogProps) {
  const { t } = useTranslation();
  const fullName =
    candidate.name ||
    (candidate.firstName && candidate.lastName
      ? `${candidate.firstName} ${candidate.lastName}`
      : candidate.firstName || candidate.lastName || t('candidateReports.candidate.unknownCandidate'));

  const overallScore = candidate.overAllScore ?? 0;

  const getFitStatus = (score: number) => {
    if (score >= 80)
      return {
        label: t('candidates.jobFit.fitStatus.excellentFit'),
        icon: CheckCircle,
        color: 'text-emerald-600'
      };
    if (score >= 60)
      return { label: t('candidates.jobFit.fitStatus.goodFit'), icon: CheckCircle, color: 'text-blue-600' };
    if (score >= 40)
      return {
        label: t('candidates.jobFit.fitStatus.moderateFit'),
        icon: AlertCircle,
        color: 'text-yellow-600'
      };
    return { label: t('candidates.jobFit.fitStatus.poorFit'), icon: XCircle, color: 'text-red-600' };
  };

  const fitStatus = getFitStatus(overallScore);
  const FitIcon = fitStatus.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-md'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <FitIcon className={`h-5 w-5 ${fitStatus.color}`} />
            {t('candidates.jobFit.title')}
          </DialogTitle>
          <DialogDescription>
            {t('candidates.jobFit.description').replace('{{candidateName}}', fullName)}
          </DialogDescription>
        </DialogHeader>
        <div className='space-y-4'>
          <div className='flex items-center justify-between'>
            <span className='text-sm font-medium'>{t('candidates.jobFit.overallScore')}</span>
            <Badge variant={overallScore >= 60 ? 'default' : 'destructive'}>
              {overallScore}%
            </Badge>
          </div>
          <div className='flex items-center gap-2'>
            <span className='text-sm font-medium'>{t('candidates.jobFit.status')}</span>
            <span className={`text-sm font-medium ${fitStatus.color}`}>
              {fitStatus.label}
            </span>
          </div>
          <Separator />
          <div className='space-y-2'>
            <h4 className='text-sm font-medium'>{t('candidates.jobFit.assessmentDetails')}</h4>
            <p className='text-muted-foreground text-sm leading-relaxed'>
              {candidate.jobFitReason || t('candidates.jobFit.noAssessment')}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
