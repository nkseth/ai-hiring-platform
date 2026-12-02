'use client';

import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider
} from '@/components/ui/tooltip';
import {
  Search,
  UserCheck,
  ClipboardList,
  MessageCircle,
  FileText,
  UserPlus,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  SkipForward,
  Copy,
  RefreshCw
} from 'lucide-react';

import type { StageStatus } from '@/types/candidate';
import { stageStatusLabel } from '@/lib/stage-status';

interface StageCircleProps {
  stageType: string;
  stageLabel: string;
  status: StageStatus;
  stageScore?: string | null;
  processingProgress?: number;
  isProcessingStage?: boolean;
  onClick: () => void;
}

const STAGE_ICONS = {
  SOURCING: Search,
  SCREENING: UserCheck,
  ASSESSMENT: ClipboardList,
  INTERVIEW: MessageCircle,
  OFFER: FileText,
  HIRING: UserPlus
};

export function StageCircle({
  stageType,
  stageLabel,
  status,
  stageScore,
  processingProgress = 0,
  isProcessingStage,
  onClick
}: StageCircleProps) {
  // HIRING stage is never clickable (no dialog)
  // Allow opening the popup for failed (and other terminal) statuses too – only block NOT_STARTED and HIRING
  const failureStatuses: StageStatus[] = [
    'FAILED',
    'REJECTED',
    'LEVEL_FAILED',
    'LEVEL_FAILED_MAX_ATTEMPTS',
    'STAGE_FAILED',
    'STAGE_FAILED_MAX_ATTEMPTS',
    'CANDIDATE_FAILED',
    'CANDIDATE_FAILED_MAX_ATTEMPTS',
    'QUEUE_FAILED'
  ];

  const isClickable =
    stageType !== 'HIRING' &&
    (
      status === 'COMPLETED' ||
      status === 'IN_PROGRESS' ||
      status === 'PROCESSING' ||
      status === 'RETRYING' ||
      status === 'SKIPPED' ||
      status === 'CANCELED' ||
      status === 'DUPLICATE' ||
      status === 'QUEUE_DUPLICATE' ||
      failureStatuses.includes(status) ||
      (isProcessingStage &&
        processingProgress !== undefined &&
        processingProgress >= 100)
    );
  const StageIcon =
    STAGE_ICONS[stageType as keyof typeof STAGE_ICONS] || Search;

  const getStageColors = () => {
    // If we're getting real-time progress updates, use the processing style
    // but transition to completed when it reaches 100%
    if (
      isProcessingStage &&
      processingProgress !== undefined &&
      processingProgress > 0
    ) {
      // When progress is 100%, show as completed
      if (processingProgress >= 100) {
        return 'border-emerald-500/60 bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600 text-white shadow-xl shadow-emerald-500/30 ring-2 ring-emerald-400/20';
      }
      return 'border-blue-500/60 bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 text-white shadow-xl shadow-blue-500/30 ring-2 ring-blue-400/20';
    }
    
    // Enhanced color mapping with improved gradients and shadows
    switch (status) {
      case 'COMPLETED':
        return 'border-emerald-500/60 bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600 text-white shadow-xl shadow-emerald-500/30 ring-2 ring-emerald-400/20';
      case 'IN_PROGRESS':
      case 'PROCESSING':
        return 'border-blue-500/60 bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 text-white shadow-xl shadow-blue-500/30 ring-2 ring-blue-400/20';
      case 'RETRYING':
        return 'border-amber-500/60 bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 text-white shadow-xl shadow-amber-500/30 ring-2 ring-amber-400/20';
      case 'FAILED':
      case 'REJECTED':
      case 'LEVEL_FAILED':
      case 'LEVEL_FAILED_MAX_ATTEMPTS':
      case 'STAGE_FAILED':
      case 'STAGE_FAILED_MAX_ATTEMPTS':
      case 'CANDIDATE_FAILED':
      case 'CANDIDATE_FAILED_MAX_ATTEMPTS':
      case 'QUEUE_FAILED':
        return 'border-red-500/60 bg-gradient-to-br from-red-400 via-red-500 to-red-600 text-white shadow-xl shadow-red-500/30 ring-2 ring-red-400/20';
      case 'DUPLICATE':
      case 'QUEUE_DUPLICATE':
        return 'border-orange-500/60 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600 text-white shadow-xl shadow-orange-500/30 ring-2 ring-orange-400/20';
      case 'SKIPPED':
        return 'border-slate-400/60 bg-gradient-to-br from-slate-300 via-slate-400 to-slate-500 text-white shadow-xl shadow-slate-400/30 ring-2 ring-slate-300/20';
      case 'CANCELED':
        return 'border-yellow-500/60 bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 text-white shadow-xl shadow-yellow-500/30 ring-2 ring-yellow-400/20';
      case 'NOT_STARTED':
      default:
        return 'border-slate-300/60 dark:border-slate-600/60 bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200 dark:from-slate-700 dark:via-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400 shadow-lg hover:shadow-xl hover:border-slate-400/60 dark:hover:border-slate-500/60 transition-all duration-200';
    }
  };

  const getStageContent = () => {
    // Show real-time progress percentage when a stage is being processed
    // but show score or completion icon when it reaches 100%
    if (
      isProcessingStage &&
      processingProgress !== undefined &&
      processingProgress > 0
    ) {
      // If processing is complete (100%)
      if (processingProgress >= 100) {
        // For HIRING stage, always show icon, never score
        if (stageType === 'HIRING') {
          return <CheckCircle2 className='h-5 w-5' />;
        }
        // For other stages, if we have a score, show it (including 0%)
        if (stageScore !== null && stageScore !== undefined && stageScore !== '' && stageScore.length > 0) {
          return <span className='text-xs font-bold'>{stageScore}</span>;
        }
        // Otherwise show completion icon
        return <CheckCircle2 className='h-5 w-5' />;
      }
      // Show progress percentage if not yet complete
      return <span className='text-xs font-bold'>{processingProgress}%</span>;
    }

    // For HIRING stage, always show icon only (no score) even when completed
    if (stageType === 'HIRING' && status === 'COMPLETED') {
      return <CheckCircle2 className='h-5 w-5' />;
    }

    // Show stage score only (no icon) for completed stages (except HIRING)
    // Explicitly handle zero scores and other valid scores
    if (
      status === 'COMPLETED' &&
      stageScore !== null &&
      stageScore !== undefined &&
      stageScore !== '' &&
      (typeof stageScore === 'string' && stageScore.length > 0)
    ) {
      return <span className='text-xs font-bold'>{stageScore}</span>;
    }

    // Show icons based on status
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle2 className='h-5 w-5' />;
      case 'FAILED':
      case 'REJECTED':
      case 'LEVEL_FAILED':
      case 'LEVEL_FAILED_MAX_ATTEMPTS':
      case 'STAGE_FAILED':
      case 'STAGE_FAILED_MAX_ATTEMPTS':
      case 'CANDIDATE_FAILED':
      case 'CANDIDATE_FAILED_MAX_ATTEMPTS':
      case 'QUEUE_FAILED':
        return <X className='h-5 w-5' />;
      case 'RETRYING':
        return <RefreshCw className='h-4 w-4 animate-spin' />;
      case 'DUPLICATE':
      case 'QUEUE_DUPLICATE':
        return <Copy className='h-4 w-4' />;
      case 'SKIPPED':
        return <SkipForward className='h-5 w-5' />;
      case 'CANCELED':
        return <AlertCircle className='h-5 w-5' />;
      case 'IN_PROGRESS':
      case 'PROCESSING':
        return <Clock className='h-5 w-5 animate-pulse' />;
      default:
        // Show stage icon for not started stages
        return <StageIcon className='h-5 w-5' />;
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onClick}
            disabled={!isClickable}
            className={cn(
              'group relative flex h-14 w-14 items-center justify-center rounded-full border-2 backdrop-blur-sm transition-all duration-300 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none',
              getStageColors(),
              isClickable
                ? 'cursor-pointer hover:scale-110 active:scale-95'
                : 'cursor-default',
              'transform-gpu' // Hardware acceleration for smooth animations
            )}
          >
            {getStageContent()}

            {/* Enhanced processing animation ring */}
            {isProcessingStage &&
              processingProgress !== undefined &&
              processingProgress > 0 &&
              processingProgress < 100 && (
                <>
                  <div className='absolute inset-0 animate-ping rounded-full border-2 border-current opacity-20' />
                  <div className='absolute -inset-1 animate-pulse rounded-full bg-gradient-to-r from-blue-400/20 to-blue-600/20 blur-sm' />
                </>
              )}

            {/* Subtle glow effect on hover */}
            <div className='pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br from-white/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100'></div>
          </button>
        </TooltipTrigger>
        <TooltipContent
          side='top'
          className='max-w-xs border border-slate-200/60 bg-white/95 p-3 shadow-xl backdrop-blur-sm dark:border-slate-700/60 dark:bg-slate-800/95'
        >
          <div className='space-y-2 text-center'>
            <div className='text-sm font-semibold text-slate-800 dark:text-slate-200'>
              {stageLabel}
            </div>
            <div className='flex items-center justify-center gap-1.5 rounded-md bg-slate-100/80 text-slate-700 dark:text-slate-100/80 px-2 py-1 text-xs dark:bg-slate-700/80'>
              {status === 'COMPLETED' && (
                <CheckCircle2 className='h-3 w-3 text-emerald-500' />
              )}
              {(status === 'IN_PROGRESS' || status === 'PROCESSING') && (
                <Clock className='h-3 w-3 animate-spin text-blue-500' />
              )}
              {status === 'RETRYING' && (
                <RefreshCw className='h-3 w-3 animate-spin text-amber-500' />
              )}
              {(status === 'FAILED' || status === 'REJECTED' || 
                status === 'LEVEL_FAILED' || status === 'LEVEL_FAILED_MAX_ATTEMPTS' ||
                status === 'STAGE_FAILED' || status === 'STAGE_FAILED_MAX_ATTEMPTS' ||
                status === 'CANDIDATE_FAILED' || status === 'CANDIDATE_FAILED_MAX_ATTEMPTS' ||
                status === 'QUEUE_FAILED') && (
                <X className='h-3 w-3 text-red-500' />
              )}
              {(status === 'DUPLICATE' || status === 'QUEUE_DUPLICATE') && (
                <Copy className='h-3 w-3 text-orange-500' />
              )}
              {status === 'SKIPPED' && (
                <SkipForward className='h-3 w-3 text-slate-400' />
              )}
              {status === 'CANCELED' && (
                <AlertCircle className='h-3 w-3 text-yellow-500' />
              )}
              <span className='font-medium'>{stageStatusLabel(status)}</span>
            </div>
            {status === 'COMPLETED' && stageScore && stageType !== 'HIRING' && (
              <div className='rounded bg-emerald-50/80 px-2 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'>
                Score: {stageScore}
              </div>
            )}
            {isProcessingStage &&
              processingProgress !== undefined &&
              processingProgress > 0 &&
              processingProgress < 100 && (
                <div className='rounded bg-blue-50/80 px-2 py-1 text-xs font-medium text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'>
                  Progress: {processingProgress}%
                </div>
              )}
            {isProcessingStage &&
              processingProgress !== undefined &&
              processingProgress >= 100 &&
              !stageScore && (
                <div className='rounded bg-emerald-50/80 px-2 py-1 text-xs font-medium text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'>
                  Process Complete ✓
                </div>
              )}
            {isClickable && (
              <div className='mt-2 border-t border-slate-200/60 pt-2 text-xs text-slate-500 dark:border-slate-700/60 dark:text-slate-400'>
                Click to see the full report
              </div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
