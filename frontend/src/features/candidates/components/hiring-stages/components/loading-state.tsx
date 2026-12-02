'use client';

import { Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

export function LoadingState() {
  const { t } = useTranslation();
  
  return (
    <div className='flex flex-col items-center justify-center py-8 space-y-2'>
      <Loader2 className='h-8 w-8 animate-spin text-primary' />
      <span className='text-sm'>{t('hiringStages.loadingState.loading')}</span>
    </div>
  );
}
