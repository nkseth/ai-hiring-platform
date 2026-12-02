'use client';

import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { InfoIcon } from 'lucide-react';

interface ScoreItem {
  key: string;
  value: number;
  description?: string;
}

interface ScoreBreakdownProps {
  items: ScoreItem[];
  showPercentage?: boolean;
  className?: string;
}

export function ScoreBreakdown({ items, showPercentage = true, className }: ScoreBreakdownProps) {
  // Helper to get score color
  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 50) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };
  
  // Helper to get progress color
  const getProgressColor = (score: number) => {
    if (score >= 75) return 'bg-emerald-500';
    if (score >= 50) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item) => (
        item.value !== undefined && (
          <div key={item.key} className='flex flex-col'>
            <div className="flex items-center gap-1.5">
              <span className='text-xs text-muted-foreground'>
                {item.key}
              </span>
              {item.description && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <InfoIcon className="h-3 w-3 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent side="right" className="max-w-60">
                      <p className="text-xs">{item.description}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <div className='flex items-center gap-2'>
              <Progress
                value={item.value}
                className={`h-2 [&>div]:${getProgressColor(item.value)}`}
              />
              {showPercentage && (
                <span className={cn('text-sm font-medium w-8', getScoreColor(item.value))}>
                  {item.value}%
                </span>
              )}
            </div>
          </div>
        )
      ))}
    </div>
  );
}
