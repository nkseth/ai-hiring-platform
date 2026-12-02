'use client';

import { Activity } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { StageStatusBadge } from '../stage-status-badge';
import type { ProcessingProgress } from '../types';
import { useTranslation } from '@/components/providers/i18n-provider';

interface RealTimeProcessingProps {
  candidateProgress: ProcessingProgress;
  isConnected?: boolean;
  formatDateFn: (dateString: string) => string;
}

export function RealTimeProcessing({ 
  candidateProgress, 
  isConnected,
  formatDateFn 
}: RealTimeProcessingProps) {
  const { t } = useTranslation();
  
  // Format date to avoid serializable props issue
  const formatDate = (dateString: string) => {
    if (!dateString) return '—';
    return formatDateFn(dateString);
  };

  const getStageDisplayName = (eventType: string) => {
    const stageNames: { [key: string]: string } = {
      'SOURCING': t('hiringStages.realTimeProcessing.stageNames.sourcing'),
      'SCREENING': t('hiringStages.realTimeProcessing.stageNames.screening'),
      'ASSESSMENT': t('hiringStages.realTimeProcessing.stageNames.assessment'),
      'INTERVIEW': t('hiringStages.realTimeProcessing.stageNames.interview'),
      'OFFER': t('hiringStages.realTimeProcessing.stageNames.offer'),
      'job-progress': t('hiringStages.realTimeProcessing.stageNames.jobProgress')
    };
    return stageNames[eventType] || eventType.replace(/_/g, ' ');
  };

  return (
    <div className='space-y-4'>
      <h4 className='flex items-center gap-2 text-sm font-medium'>
        <Activity className='h-4 w-4' />
        {getStageDisplayName(candidateProgress.eventType)} - {t('hiringStages.realTimeProcessing.title')}
      </h4>
      <div className='space-y-3'>
        <div className='flex items-center justify-between'>
          <span className='text-sm'>{t('hiringStages.realTimeProcessing.progress')}</span>
          <span className='text-sm font-semibold'>
            {candidateProgress.progress}%
          </span>
        </div>
        <Progress
          value={candidateProgress.progress}
          className='h-2'
        />

        <div className='flex items-center justify-between'>
          <span className='text-sm font-medium'>
            {t('hiringStages.realTimeProcessing.candidateId')}
          </span>
          <code className='bg-muted rounded px-2 py-1 font-mono text-xs'>
            {candidateProgress.candidateId}
          </code>
        </div>

        <div className='flex items-center justify-between'>
          <span className='text-sm font-medium'>
            {t('hiringStages.realTimeProcessing.processingStage')}
          </span>
          <StageStatusBadge status='IN_PROGRESS' />
        </div>

        <div className='flex items-center justify-between'>
          <span className='text-sm font-medium'>
            {t('hiringStages.realTimeProcessing.stageType')}
          </span>
          <span className='text-xs font-mono bg-muted px-2 py-1 rounded'>
            {getStageDisplayName(candidateProgress.eventType)}
          </span>
        </div>

        {candidateProgress.status && (
          <div className='flex items-center justify-between'>
            <span className='text-sm font-medium'>
              {t('hiringStages.realTimeProcessing.currentStatus')}
            </span>
            <span className='text-xs font-semibold px-2 py-1 rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'>
              {candidateProgress.status.replace(/_/g, ' ')}
            </span>
          </div>
        )}

        <div className='flex items-center justify-between'>
          <span className='text-sm font-medium'>
            {t('hiringStages.realTimeProcessing.lastUpdated')}
          </span>
          <span className='text-muted-foreground text-sm'>
            {formatDate(candidateProgress.timestamp)}
          </span>
        </div>

        {isConnected && (
          <div className='flex items-center gap-2 text-xs text-emerald-600'>
            <div className='h-2 w-2 animate-pulse rounded-full bg-emerald-500' />
            {t('hiringStages.realTimeProcessing.liveUpdatesActive')}
          </div>
        )}
      </div>
    </div>
  );
}
