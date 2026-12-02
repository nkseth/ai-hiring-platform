'use client';

import { StageStatusBadge } from '../stage-status-badge';
import { useTranslation } from '@/components/providers/i18n-provider';
import type { StageProgressItem } from '@/types/candidate';

interface StageStatusSectionProps {
  stageData: StageProgressItem;
  formatDate: (dateString: string) => string;
}

export function StageStatusSection({ stageData, formatDate }: StageStatusSectionProps) {
  const { t } = useTranslation();
  
  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <span className='text-sm font-medium'>{t('candidateReports.stageDetails.stageStatus')}</span>
        <StageStatusBadge status={stageData.status} />
      </div>

      {stageData.startedAt && (
        <div className='flex items-center justify-between'>
          <span className='text-sm font-medium'>{t('candidateReports.stageDetails.startedDate')}</span>
          <span className='text-muted-foreground text-sm'>
            {formatDate(stageData.startedAt)}
          </span>
        </div>
      )}

      {stageData.completedAt && (
        <div className='flex items-center justify-between'>
          <span className='text-sm font-medium'>{t('candidateReports.stageDetails.completedDate')}</span>
          <span className='text-muted-foreground text-sm'>
            {formatDate(stageData.completedAt)}
          </span>
        </div>
      )}

      {stageData.stageScore && (
        <div className='flex items-center justify-between'>
          <span className='text-sm font-medium'>{t('candidateReports.stageDetails.stageScore')}</span>
          <span className='text-sm font-semibold'>
            {stageData.stageScore}
          </span>
        </div>
      )}
    </div>
  );
}
