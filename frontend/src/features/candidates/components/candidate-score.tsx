'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { Candidate } from '@/types/candidate';
import { JobFitDialog } from './job-fit-dialog';

interface CandidateScoreProps {
  candidate: Candidate;
  size?: 'sm' | 'md' | 'lg';
}

export function CandidateScore({
  candidate,
  size = 'md'
}: CandidateScoreProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const overallScore = candidate.overAllScore ?? 0;
  const getScoreColors = () => {
    if (overallScore >= 80) {
      return 'border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 dark:shadow-emerald-900/30';
    }
    if (overallScore >= 60) {
      return 'border-amber-500 bg-amber-500 text-white shadow-lg shadow-amber-500/20 dark:shadow-amber-900/30';
    }
    return 'border-red-500 bg-red-500 text-white shadow-lg shadow-red-500/20 dark:shadow-red-900/30';
  };

  const getScoreStatus = () => {
    if (overallScore >= 80) return 'Excellent';
    if (overallScore >= 60) return 'Good';
    return 'Review';
  };

  const getStatusColor = () => {
    if (overallScore >= 80) {
      return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50';
    }
    if (overallScore >= 60) {
      return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/50';
    }
    return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/50';
  };

  const sizeClasses = {
    sm: 'h-10 w-10 text-xs',
    md: 'h-12 w-12 text-sm',
    lg: 'h-14 w-14 text-base'
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className='flex flex-col items-center gap-1'>
          <button
            type='button'
            onClick={() => setDialogOpen(true)}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={cn(
              'relative flex cursor-pointer items-center justify-center rounded-full border-2 font-bold transition-all duration-300 hover:scale-110 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none',
              getScoreColors(),
              sizeClasses[size],
        
            )}
            style={{
              boxShadow: isHovered ? '0 0 15px rgba(0, 0, 0, 0.15)' : ''
            }}
            aria-label='Show overall score details'
          >
            {overallScore}
          </button>
          <span className={cn('rounded border px-1.5 py-0.5 text-[11px] font-medium', getStatusColor())}>
            {getScoreStatus()}
          </span>
          </div>
        </TooltipTrigger>
        <TooltipContent
          side='top'
          className='max-w-[200px] overflow-hidden p-0'
        >
          <div className='space-y-1 p-3'>
            <div className='text-center font-medium'>Overall Score</div>
            <div className='flex items-center justify-center gap-2 pt-1'>
              <div className='text-center text-2xl font-bold'>
                {overallScore}
              </div>
              <div className='text-xs'>/100</div>
            </div>

            {/* Progress bar */}
            <div className='mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700'>
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500 ease-out',
                  overallScore >= 80
                    ? 'bg-emerald-500'
                    : overallScore >= 60
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                )}
                style={{ width: `${overallScore}%` }}
              />
            </div>

            {/* Status badge */}
            {/* <div className='flex justify-center pt-1'>
              <span
                className={cn('rounded border px-2 py-0.5 text-xs font-medium')}
              >
                {getScoreStatus()}
              </span>
            </div> */}

            <div className='mt-1 pt-2 text-center text-xs'>
              Click for detailed analysis
            </div>
          </div>
        </TooltipContent>
      </Tooltip>

      <JobFitDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        candidate={candidate}
      />
    </TooltipProvider>
  );
}
