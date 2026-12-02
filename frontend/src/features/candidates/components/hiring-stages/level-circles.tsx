'use client';

import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { CheckCircle2, Clock, AlertCircle, X, SkipForward } from 'lucide-react';
import type { LevelProgressItem, StageStatus } from '@/types/candidate';

interface LevelCirclesProps {
  levels: LevelProgressItem[];
  stageStatus: StageStatus;
  stageKey: string; // Keep in props for future extensibility
}

export function LevelCircles({ levels, stageKey }: LevelCirclesProps) {
  // stageKey is used as a data-attribute on the container for debugging
  const getLevelColor = (status: StageStatus) => {
    // Even when stage is completed, respect the individual level status
    // This ensures accurate visual representation of skipped, failed, or other status levels
    
    // Enhanced color mapping with improved gradients and shadows for rounded squares
    switch (status) {
      case 'COMPLETED':
        return 'border-emerald-500/60 bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/25 ring-1 ring-emerald-400/20';
      case 'IN_PROGRESS':
        return 'border-blue-500/60 bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25 ring-1 ring-blue-400/20 animate-pulse';
      case 'FAILED':
        return 'border-red-500/60 bg-gradient-to-br from-red-400 via-red-500 to-red-600 text-white shadow-lg shadow-red-500/25 ring-1 ring-red-400/20';
      case 'REJECTED':
        return 'border-pink-500/60 bg-gradient-to-br from-pink-400 via-pink-500 to-pink-600 text-white shadow-lg shadow-pink-500/25 ring-1 ring-pink-400/20';
      case 'SKIPPED':
        return 'border-slate-400/60 bg-gradient-to-br from-slate-300 via-slate-400 to-slate-500 text-white shadow-lg shadow-slate-400/25 ring-1 ring-slate-300/20';
      case 'CANCELED':
        return 'border-yellow-500/60 bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 text-white shadow-lg shadow-yellow-500/25 ring-1 ring-yellow-400/20';
      case 'NOT_STARTED':
      default:
        return 'border-slate-300/60 dark:border-slate-600/60 bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200 dark:from-slate-700 dark:via-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400 shadow-md hover:border-slate-400/60 dark:hover:border-slate-500/60 hover:shadow-lg transition-all duration-200';
    }
  };
  
  const getLevelContent = (level: LevelProgressItem) => {
    // Always show the actual level status, even when stage is completed
    // This ensures accurate representation of level progress
    
    switch (level.status) {
      case 'COMPLETED':
        return level.levelScore ? 
          <span className='text-[10px] font-bold leading-none'>{level.levelScore}</span> : 
          <CheckCircle2 className='h-2.5 w-2.5' />;
      case 'FAILED':
      case 'REJECTED':
        return <X className='h-2.5 w-2.5' />;
      case 'SKIPPED':
        return <SkipForward className='h-2.5 w-2.5' />;
      case 'CANCELED':
        return <AlertCircle className='h-2.5 w-2.5' />;
      case 'IN_PROGRESS':
        return <Clock className='h-2.5 w-2.5' />;
      default:
        return <div className='h-1 w-1 rounded-full bg-current opacity-60'></div>;
    }
  };

  // Show a placeholder connector if there are no levels (to maintain consistent spacing)
  if (!levels || levels.length === 0) {
    return (
      <div 
        className="absolute -bottom-20 left-1/2 transform -translate-x-1/2 flex flex-col items-center"
        data-stage-key={stageKey}
        data-placeholder="true"
      >
        {/* Enhanced vertical connector line with gradient effect */}
        <div className="w-[3px] h-6 bg-gradient-to-b from-slate-300 via-slate-400 to-slate-200 dark:from-slate-600 dark:via-slate-700 dark:to-slate-800 rounded-full shadow-sm"></div>
        {/* Enhanced placeholder level with rounded square design */}
        <div className="mt-2">
          <div className="h-4 w-4 rounded-md border border-slate-300/60 dark:border-slate-600/60 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 shadow-md transition-all duration-300 hover:shadow-lg hover:scale-105 cursor-default"></div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="absolute -bottom-20 left-1/2 transform -translate-x-1/2 flex flex-col items-center"
      data-stage-key={stageKey}
    >
      {/* Enhanced vertical connector line with gradient effect */}
      <div className="w-[3px] h-6 bg-gradient-to-b from-slate-400 via-slate-500 to-slate-300 dark:from-slate-500 dark:via-slate-600 dark:to-slate-700 rounded-full shadow-sm"></div>
      
      {/* Level squares with enhanced styling - horizontal layout for multiple levels */}
      <div className={cn(
        "flex mt-2 items-center",
        levels.length > 2 ? "flex-row gap-1.5" : "flex-col gap-1.5"
      )}>
        {levels.map((level, index) => (
          <Tooltip key={level.id}>
            <TooltipTrigger asChild>
              <div
                className={cn(
                  'group relative flex h-4 w-4 items-center justify-center rounded-md border transition-all duration-300 cursor-pointer',
                  'hover:scale-110 hover:rotate-3 active:scale-95',
                  'backdrop-blur-sm',
                  getLevelColor(level.status)
                )}
                style={{
                  animationDelay: `${index * 100}ms`
                }}
              >
                {getLevelContent(level)}
                
                {/* Subtle glow effect on hover */}
                <div className="absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-white/20 to-transparent pointer-events-none"></div>
                
                {/* Processing indicator for in-progress levels */}
                {level.status === 'IN_PROGRESS' && (
                  <div className="absolute -inset-0.5 rounded-lg bg-gradient-to-r from-blue-400 to-blue-600 opacity-75 blur-sm animate-pulse"></div>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="p-3 shadow-xl border border-slate-200/60 dark:border-slate-700/60 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm">
              <div className='text-center space-y-1'>
                <div className='font-medium text-xs text-slate-800 dark:text-slate-200'>{level.name}</div>
                <div className='text-xs flex items-center justify-center gap-1.5 py-1 px-2 rounded-md bg-slate-100/80 dark:bg-slate-700/80'>
                  {level.status === 'COMPLETED' && <CheckCircle2 className='h-3 w-3 text-emerald-500' />}
                  {level.status === 'IN_PROGRESS' && <Clock className='h-3 w-3 text-blue-500 animate-spin' />}
                  {level.status === 'FAILED' && <X className='h-3 w-3 text-red-500' />}
                  {level.status === 'REJECTED' && <X className='h-3 w-3 text-pink-500' />}
                  {level.status === 'SKIPPED' && <SkipForward className='h-3 w-3 text-slate-400' />}
                  {level.status === 'CANCELED' && <AlertCircle className='h-3 w-3 text-yellow-500' />}
                  <span className='font-medium'>{level.status.replace('_', ' ')}</span>
                </div>
                {level.status === 'COMPLETED' && level.levelScore && (
                  <div className='text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-900/20 px-2 py-1 rounded'>
                    Score: {level.levelScore}
                  </div>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
