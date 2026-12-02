'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

interface PersonalityDisplayProps {
  personality: {
    personality_description?: string;
    candidate_traits?: Record<string, boolean>;
    job_compatibility?: string;
  };
  className?: string;
}

export function PersonalityDisplay({ personality, className }: PersonalityDisplayProps) {
  const { t } = useTranslation();
  const traits = personality.candidate_traits 
    ? Object.entries(personality.candidate_traits)
        .filter(([, value]) => value)
        .map(([trait]) => trait)
    : [];

  return (
    <div className={cn('space-y-4', className)}>
      {personality.personality_description && (
        <div className="p-3 bg-slate-50/80 dark:bg-slate-900/50 rounded-md">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {personality.personality_description}
          </p>
        </div>
      )}
      
      {traits.length > 0 && (
        <div>
          <div className="text-xs font-medium mb-2">{t('candidateReports.personalityDisplay.personalityTraits')}</div>
          <div className="flex flex-wrap gap-1">
            {traits.map((trait) => (
              <Badge
                key={trait}
                variant='outline'
                className='bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
              >
                {trait}
              </Badge>
            ))}
          </div>
        </div>
      )}
      
      {personality.job_compatibility && (
        <div className="mt-3">
          <div className="text-xs font-medium mb-2">{t('candidateReports.personalityDisplay.jobCompatibility')}</div>
          <div className="p-3 bg-blue-50/80 dark:bg-blue-950/50 rounded-md border border-blue-100 dark:border-blue-900">
            <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
              {personality.job_compatibility}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
