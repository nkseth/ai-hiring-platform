'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { CompletionStatus } from './types';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

interface CompletionAlertProps {
  completionStatus: CompletionStatus | null;
}

export function CompletionAlert({ completionStatus }: CompletionAlertProps) {
  const { t } = useTranslation();
  
  if (!completionStatus) {
    return null;
  }

  // Show success message when ready to publish
  if (completionStatus.canPublish) {
    return (
      <Alert className='mb-6 border-green-500/50 bg-green-500/10'>
        <CheckCircle className='h-4 w-4 text-green-600' />
        <AlertTitle className='text-green-900 dark:text-green-100'>
          {t('jobs.draftEditor.readyToPublish')}
        </AlertTitle>
        <AlertDescription className='text-green-800 dark:text-green-200'>
          {t('jobs.draftEditor.readyToPublishDescription')}
        </AlertDescription>
      </Alert>
    );
  }

  // Show missing fields if any
  if (completionStatus.missingFields && completionStatus.missingFields.length > 0) {
    const percentage = completionStatus.completionPercentage;
    return (
      <Alert className={cn(
        'mb-6',
        percentage > 50 
          ? 'border-blue-500/50 bg-blue-500/10' 
          : 'border-amber-500/50 bg-amber-500/10'
      )}>
        <AlertCircle className={cn(
          'h-4 w-4',
          percentage > 50 ? 'text-blue-600' : 'text-amber-600'
        )} />
        <AlertTitle className={cn(
          percentage > 50 
            ? 'text-blue-900 dark:text-blue-100' 
            : 'text-amber-900 dark:text-amber-100'
        )}>
          {t('jobs.draftEditor.percentComplete').replace('{percent}', String(percentage))}
        </AlertTitle>
        <AlertDescription className={cn(
          percentage > 50 
            ? 'text-blue-800 dark:text-blue-200' 
            : 'text-amber-800 dark:text-amber-200'
        )}>
          <p className='mb-2'>
            {percentage > 50 
              ? t('jobs.draftEditor.almostThere')
              : t('jobs.draftEditor.letsGetStarted')}
          </p>
          <ul className='list-disc list-inside space-y-1'>
            {completionStatus.missingFields.map((field) => (
              <li key={field} className='text-sm'>
                {field}
              </li>
            ))}
          </ul>
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}
