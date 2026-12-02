'use client';

import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface ScoreBreakdownProps {
  scores: {
    key: string;
    value: number;
  }[];
  compact?: boolean;
  className?: string;
}

export function ScoreBreakdown({
  scores,
  compact = false,
  className
}: ScoreBreakdownProps) {
  // Helper to get score color
  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-emerald-600';
    if (score >= 50) return 'text-amber-600';
    return 'text-red-600';
  };
  
  const getProgressColor = (score: number) => {
    if (score >= 75) return 'bg-emerald-500';
    if (score >= 50) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className={cn('space-y-3', className)}>
      {scores.map((item, index) => (
        item.value !== undefined && (
          <div key={`${item.key}-${index}`} className='flex flex-col'>
            <span className='text-xs text-muted-foreground mb-1'>
              {item.key}
            </span>
            <div className='flex items-center gap-2'>
              <Progress value={item.value} 
                className={cn('h-2', compact ? 'flex-1' : '')}
                style={{
                  '--progress-background': getProgressColor(item.value)
                } as React.CSSProperties}
              />
              <span className={cn('text-sm font-medium w-8', getScoreColor(item.value))}>
                {item.value}%
              </span>
            </div>
          </div>
        )
      ))}
    </div>
  );
}
