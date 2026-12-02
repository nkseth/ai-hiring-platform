'use client';

import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldX } from 'lucide-react';
import { ScoreCircle } from './score-circle';
import { useTranslation } from '@/components/providers/i18n-provider';

interface JobFitScoreProps {
  score: number | string;
  reason?: string;
}

export function JobFitScore({ score, reason }: JobFitScoreProps) {
  const { t } = useTranslation();
  
  // Handle either numeric or string scores like "MAYBE", "GOOD", etc.
  const isNumericScore = !isNaN(Number(score));
  
  // Get job fit badge properties based on score
  const getJobFitBadgeProps = (score: string | number) => {
    if (isNumericScore) {
      const numScore = Number(score);
      if (numScore >= 80) {
        return { 
          label: t('hiringStages.jobFitScore.labels.excellent'),
          colorClass: 'bg-emerald-500', 
          icon: <CheckCircle2 className="h-4 w-4" />
        };
      }
      if (numScore >= 60) {
        return { 
          label: t('hiringStages.jobFitScore.labels.good'),
          colorClass: 'bg-green-500', 
          icon: <CheckCircle2 className="h-4 w-4" />
        };
      }
      if (numScore >= 40) {
        return { 
          label: t('hiringStages.jobFitScore.labels.fair'),
          colorClass: 'bg-amber-500', 
          icon: <AlertTriangle className="h-4 w-4" />
        };
      }
      return { 
        label: t('hiringStages.jobFitScore.labels.poor'),
        colorClass: 'bg-red-500', 
        icon: <ShieldX className="h-4 w-4" />
      };
    } else {
      // String-based scores
      const upperScore = String(score).toUpperCase();
      switch (upperScore) {
        case 'EXCELLENT':
          return { 
            label: t('hiringStages.jobFitScore.labels.excellent'),
            colorClass: 'bg-emerald-500', 
            icon: <CheckCircle2 className="h-4 w-4" />
          };
        case 'GOOD':
          return { 
            label: t('hiringStages.jobFitScore.labels.good'),
            colorClass: 'bg-emerald-500', 
            icon: <CheckCircle2 className="h-4 w-4" />
          };
        case 'MAYBE':
          return { 
            label: t('hiringStages.jobFitScore.labels.maybe'),
            colorClass: 'bg-amber-500', 
            icon: <AlertTriangle className="h-4 w-4" />
          };
        case 'FAIR':
          return { 
            label: t('hiringStages.jobFitScore.labels.fair'),
            colorClass: 'bg-amber-500', 
            icon: <AlertTriangle className="h-4 w-4" />
          };
        case 'POOR':
          return { 
            label: t('hiringStages.jobFitScore.labels.poor'),
            colorClass: 'bg-red-500', 
            icon: <ShieldX className="h-4 w-4" />
          };
        case 'NO':
          return { 
            label: t('hiringStages.jobFitScore.labels.no'),
            colorClass: 'bg-red-500', 
            icon: <ShieldX className="h-4 w-4" />
          };
        default:
          return { 
            label: upperScore || t('hiringStages.jobFitScore.labels.unknown'),
            colorClass: 'bg-slate-500', 
            icon: <HelpCircle className="h-4 w-4" />
          };
      }
    }
  };
  
  const badgeProps = getJobFitBadgeProps(score);

  return (
    <div className="flex flex-col items-center">
      {isNumericScore ? (
        <ScoreCircle 
          score={Number(score)} 
          label="Job Fit" 
          size="lg"
          tooltipContent={reason}
          showTooltip={!!reason}
        />
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Badge className={`${badgeProps.colorClass} px-3 py-1.5 text-base`}>
            <span className="flex items-center gap-1.5">
              {badgeProps.icon}
              {badgeProps.label}
            </span>
          </Badge>
          <div className="text-sm font-medium">{t('hiringStages.jobFitScore.title')}</div>
        </div>
      )}
      
      {reason && !isNumericScore && (
        <div className="mt-4 p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-md border border-blue-100 dark:border-blue-900/50 max-w-md">
          <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
            {reason}
          </p>
        </div>
      )}
    </div>
  );
}
