'use client';

import { cn } from '@/lib/utils';

interface ScoreCircleProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

export function ScoreCircle({
  score,
  size = 'md',
  label,
  className
}: ScoreCircleProps) {
  const getScoreColor = (score: number) => {
    if (score >= 75) return '#10b981'; // emerald-500
    if (score >= 50) return '#f59e0b'; // amber-500
    return '#ef4444'; // red-500
  };

  const getSizeClass = () => {
    switch (size) {
      case 'sm': return 'h-24 w-24';
      case 'lg': return 'h-40 w-40';
      default: return 'h-32 w-32';
    }
  };

  const getTextSize = () => {
    switch (size) {
      case 'sm': return 'text-2xl';
      case 'lg': return 'text-4xl';
      default: return 'text-3xl';
    }
  };

  const getLabelSize = () => {
    switch (size) {
      case 'sm': return 'text-[10px]';
      case 'lg': return 'text-sm';
      default: return 'text-xs';
    }
  };

  return (
    <div className={cn('flex flex-col items-center justify-center', className)}>
      <div className={cn('relative', getSizeClass())}>
        <svg className='h-full w-full' viewBox='0 0 100 100'>
          {/* Background circle */}
          <circle
            cx='50'
            cy='50'
            r='40'
            fill='none'
            stroke='currentColor'
            strokeWidth='8'
            strokeOpacity='0.2'
          />
          {/* Foreground circle with score */}
          <circle
            cx='50'
            cy='50'
            r='40'
            fill='none'
            stroke={getScoreColor(score)}
            strokeWidth='8'
            strokeDasharray={`${score * 2.51} 251`}
            strokeDashoffset='0'
            strokeLinecap='round'
            transform='rotate(-90 50 50)'
          />
        </svg>
        <div className='absolute inset-0 flex flex-col items-center justify-center'>
          <span className={cn('font-bold', getTextSize())}>
            {score}
          </span>
          {label && (
            <span className={cn('text-muted-foreground', getLabelSize())}>
              {label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
