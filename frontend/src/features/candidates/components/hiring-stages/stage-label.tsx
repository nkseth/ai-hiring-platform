import { cn } from '@/lib/utils';
import type { StageStatus } from '@/types/candidate';

interface StageLabelProps {
  label: string;
  status: StageStatus;
}

export function StageLabel({ label, status }: StageLabelProps) {
  const getLabelColor = () => {
    switch (status) {
      case 'COMPLETED':
        return 'text-emerald-700 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-900/20 border-emerald-200/60 dark:border-emerald-700/60';
      case 'IN_PROGRESS':
      case 'PROCESSING':
        return 'text-blue-700 dark:text-blue-300 bg-blue-50/80 dark:bg-blue-900/20 border-blue-200/60 dark:border-blue-700/60';
      case 'RETRYING':
        return 'text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-900/20 border-amber-200/60 dark:border-amber-700/60';
      case 'FAILED':
      case 'LEVEL_FAILED':
      case 'LEVEL_FAILED_MAX_ATTEMPTS':
      case 'STAGE_FAILED':
      case 'STAGE_FAILED_MAX_ATTEMPTS':
      case 'CANDIDATE_FAILED':
      case 'CANDIDATE_FAILED_MAX_ATTEMPTS':
      case 'QUEUE_FAILED':
        return 'text-red-700 dark:text-red-300 bg-red-50/80 dark:bg-red-900/20 border-red-200/60 dark:border-red-700/60';
      case 'REJECTED':
        return 'text-pink-700 dark:text-pink-300 bg-pink-50/80 dark:bg-pink-900/20 border-pink-200/60 dark:border-pink-700/60';
      case 'DUPLICATE':
      case 'QUEUE_DUPLICATE':
        return 'text-orange-700 dark:text-orange-300 bg-orange-50/80 dark:bg-orange-900/20 border-orange-200/60 dark:border-orange-700/60';
      case 'SKIPPED':
        return 'text-slate-600 dark:text-slate-300 bg-slate-50/80 dark:bg-slate-800/20 border-slate-200/60 dark:border-slate-700/60';
      case 'CANCELED':
        return 'text-yellow-700 dark:text-yellow-300 bg-yellow-50/80 dark:bg-yellow-900/20 border-yellow-200/60 dark:border-yellow-700/60';
      case 'NOT_STARTED':
      default:
        return 'text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/60 border-slate-200/40 dark:border-slate-700/40';
    }
  };

  return (
    <span
      className={cn(
        'inline-flex px-2 py-1 rounded-md text-center text-xs font-semibold tracking-tight transition-all duration-300 border backdrop-blur-sm shadow-sm',
        status === 'COMPLETED' || status === 'IN_PROGRESS' || status === 'PROCESSING' || status === 'RETRYING' ? 'transform scale-105 shadow-md' : '',
        getLabelColor()
      )}
    >
      {label}
    </span>
  );
}
