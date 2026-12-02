'use client';

import { Sparkles } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

export function OfferSummary() {
  const { t } = useTranslation();
  
  return (
    <div className="space-y-6">
      <div className="text-center space-y-4 flex flex-col items-center ">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-purple-500 to-pink-500">
          <Sparkles className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
            {t('hiringStages.offerSummary.title')}
          </h3>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            {t('hiringStages.offerSummary.description')}
          </p>
        </div>
      </div>
    </div>
  );
}
