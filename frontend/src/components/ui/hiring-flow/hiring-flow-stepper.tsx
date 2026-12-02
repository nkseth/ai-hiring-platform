'use client';

import { cn } from '@/lib/utils';
import { type HiringFlowStage, HiringStageType } from '@/types/hiring-flow';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';

interface HiringFlowStepperProps {
  stages: HiringFlowStage[];
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabels?: boolean;
}

const stageColors = {
  [HiringStageType.SOURCING]: 'bg-blue-500',
  [HiringStageType.SCREENING]: 'bg-amber-500',
  [HiringStageType.ASSESSMENT]: 'bg-violet-500',
  [HiringStageType.INTERVIEW]: 'bg-emerald-500',
  [HiringStageType.OFFER]: 'bg-orange-500',
  [HiringStageType.HIRING]: 'bg-rose-500'
};

const sizeClasses = {
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10'
};

export function HiringFlowStepper({
  stages,
  className,
  size = 'sm',
  showLabels = true
}: HiringFlowStepperProps) {
  const sortedStages = [...stages].sort((a, b) => a.stageOrder - b.stageOrder);

  return (
    <TooltipProvider>
      <div className={cn('flex items-center gap-2', className)}>
        {sortedStages.map((stage, index) => (
          <div key={stage.id || index} className='flex items-center'>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className='flex flex-col items-center gap-1'>
                  <div
                    className={cn(
                      'flex items-center justify-center rounded-full text-white shadow-sm transition-all hover:scale-110',
                      sizeClasses[size],
                      stageColors[stage.stageType]
                    )}
                  >
                    {index + 1}
                  </div>
                  {showLabels && (
                    <span className='text-muted-foreground max-w-16 truncate text-center text-xs'>
                      {stage.stageName}
                    </span>
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className='space-y-1'>
                  <p className='font-medium'>{stage.stageName}</p>
                  <p className='text-xs capitalize'>
                    {stage.stageType.replace('_', ' ').toLowerCase()}
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
            {index < sortedStages.length - 1 && (
              <div className='bg-muted mx-2 h-[2px] w-6 rounded-full' />
            )}
          </div>
        ))}
      </div>
    </TooltipProvider>
  );
}
