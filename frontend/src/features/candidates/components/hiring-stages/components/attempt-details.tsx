'use client';

import { StageStatusBadge } from '../stage-status-badge';
import { SourcingAttemptAnalysis } from './sourcing-attempt-analysis';
import { useTranslation } from '@/components/providers/i18n-provider';
import { formatDatesInText } from '@/lib/format';
import type { Attempt } from '@/types/candidate';

interface AttemptDetailsProps {
  attempt: Attempt;
  attemptIndex: number;
  formatDate: (dateString: string) => string;
  stageType: string;
}

export function AttemptDetails({
  attempt,
  attemptIndex,
  formatDate,
  stageType
}: AttemptDetailsProps) {
  const { t } = useTranslation();
  
  // Helper to get score color
  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-emerald-600';
    if (score >= 50) return 'text-amber-600';
    return 'text-red-600';
  };

  // Create a function that formats dates to avoid the serializable props issue
  const formatDateFn = (dateString: string) => {
    if (!dateString) return '—';
    return formatDate(dateString);
  };

  return (
    <div className='bg-muted/50 space-y-2 rounded p-3 w-full'>
      <div className='flex items-center justify-between'>
        <span className='text-xs font-medium'>
          {t('candidateReports.attemptDetails.attemptNumber').replace('{{number}}', (attemptIndex + 1).toString())}
        </span>
        <StageStatusBadge status={attempt.status} className='text-xs' />
      </div>

      {attempt.attemptScore && (
        <div className='flex items-center justify-between'>
          <span className='text-xs'>{t('candidateReports.attemptDetails.score')}</span>
          <span className='text-xs font-medium'>
            {attempt.attemptScore}
          </span>
        </div>
      )}

      {attempt.summaryFeedback && (
        <div className='space-y-1'>
          <span className='text-xs font-medium'>{t('candidateReports.attemptDetails.feedback')}</span>
          <p className='text-muted-foreground text-xs leading-relaxed'>
            {formatDatesInText(attempt.summaryFeedback)}
          </p>
        </div>
      )}

      <div className='text-muted-foreground flex items-center justify-between text-xs'>
        <span>{t('candidateReports.attemptDetails.queueId').replace('{{queueId}}', attempt.queueId?.toString() || 'N/A')}</span>
        {attempt.completedAt && (
          <span>{formatDateFn(attempt.completedAt)}</span>
        )}
      </div>

      {attempt.timeSpentSeconds && (
        <div className='text-muted-foreground flex items-center justify-between text-xs'>
          <span>{t('candidateReports.attemptDetails.duration')}</span>
          <span>
            {t('candidateReports.attemptDetails.minutes').replace('{{minutes}}', Math.round(attempt.timeSpentSeconds / 60).toString())}
          </span>
        </div>
      )}
      
      {/* SOURCING stage resume analysis details */}
      {/* {stageType === 'SOURCING' && attempt.processedData && (
        <SourcingAttemptAnalysis 
          processedData={attempt.processedData}
          getScoreColor={getScoreColor}
        />
      )} */}
    </div>
  );
}
