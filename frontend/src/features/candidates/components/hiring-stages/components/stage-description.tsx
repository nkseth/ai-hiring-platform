'use client';

import { MessageSquare } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

interface StageDescriptionProps {
  description: string;
}

export function StageDescription({ description }: StageDescriptionProps) {
  const { t } = useTranslation();
  
  if (!description) return null;

  return (
    <div className='space-y-4'>
      <h4 className='flex items-center gap-2 text-sm font-medium'>
        <MessageSquare className='h-4 w-4' />
        {t('candidateReports.stageDescription.title')}
      </h4>
      <p className='text-muted-foreground text-sm leading-relaxed'>
        {description}
      </p>
    </div>
  );
}
