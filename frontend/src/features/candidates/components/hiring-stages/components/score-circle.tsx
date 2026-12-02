'use client';

import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ScoreCircleProps {
  score: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showTooltip?: boolean;
  tooltipContent?: string;
  scoreLabel?: string;
}

export function ScoreCircle({
  score,
  label,
  size = 'md',
  showTooltip = false,
  tooltipContent,
  scoreLabel = '%'
}: ScoreCircleProps) {
  // Get score color
  const getScoreColor = () => {
    if (score >= 75) return 'stroke-emerald-500';
    if (score >= 50) return 'stroke-amber-500';
    return 'stroke-red-500';
  };
  
  // Get size
  const getSize = () => {
    switch(size) {
      case 'sm': return 'h-16 w-16';
      case 'lg': return 'h-32 w-32';
      default: return 'h-24 w-24';
    }
  };
  
  // Font size classes
  const getFontSize = () => {
    switch(size) {
      case 'sm': return 'text-lg';
      case 'lg': return 'text-3xl';
      default: return 'text-2xl';
    }
  };
  
  // Label font size
  const getLabelSize = () => {
    switch(size) {
      case 'sm': return 'text-[8px]';
      case 'lg': return 'text-xs';
      default: return 'text-[10px]';
    }
  };

  const circle = (
    <div className={cn("relative", getSize())}>
      <svg className='h-full w-full' viewBox='0 0 100 100'>
        <circle
          cx='50'
          cy='50'
          r='40'
          fill='none'
          stroke='currentColor'
          strokeWidth='8'
          strokeOpacity='0.2'
          className="dark:stroke-slate-700"
        />
        <circle
          cx='50'
          cy='50'
          r='40'
          fill='none'
          strokeWidth='8'
          strokeDasharray={`${score * 2.51} 251`}
          strokeDashoffset='0'
          strokeLinecap='round'
          transform='rotate(-90 50 50)'
          className={cn(getScoreColor())}
        />
      </svg>
      <div className='absolute inset-0 flex flex-col items-center justify-center'>
        <span className={cn('font-bold', getFontSize())}>
          {score}
          <span className="text-xs font-normal">{scoreLabel}</span>
        </span>
        {label && <span className={cn(getLabelSize())}>{label}</span>}
      </div>
    </div>
  );

  if (showTooltip && tooltipContent) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {circle}
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs max-w-60">{tooltipContent}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return circle;
}
