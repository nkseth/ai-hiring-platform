'use client';

import { Badge } from '@/components/ui/badge';
import { ScoreCircle } from './score-circle';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

interface JobFitScoreProps {
  score: number;
  qualitativeScore?: string;
  reason?: string;
  className?: string;
}

export function JobFitScore({
  score,
  qualitativeScore,
  reason,
  className
}: JobFitScoreProps) {
  const { t } = useTranslation();

  const getScoreBadgeColor = (scoreStr: string) => {
    switch (scoreStr?.toUpperCase()) {
      case 'EXCELLENT':
      case 'GOOD':
        return 'bg-emerald-500';
      case 'MAYBE':
      case 'FAIR':
        return 'bg-amber-500';
      case 'POOR':
      case 'NO':
        return 'bg-red-500';
      default:
        return 'bg-slate-500';
    }
  };

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-col items-center">
        <ScoreCircle 
          score={score} 
          size="lg"
          label={t('candidateReports.jobFitScore.title')}
        />
        
        {qualitativeScore && (
          <div className="mt-3">
            <Badge className={`${getScoreBadgeColor(qualitativeScore)} text-white px-3 py-1 text-sm`}>
              {t(`candidateReports.jobFitScore.scores.${qualitativeScore.toUpperCase()}`) || qualitativeScore}
            </Badge>
          </div>
        )}
      </div>
      
      {reason && (
        <div className="mt-4 p-4 bg-blue-50/80 dark:bg-blue-950/50 rounded-md border border-blue-100 dark:border-blue-900">
          <div className="flex items-start gap-2 mb-2">
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">{t('candidateReports.jobFitScore.analysisSummary')}</span>
          </div>
          <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
            {reason}
          </p>
        </div>
      )}
    </div>
  );
}
