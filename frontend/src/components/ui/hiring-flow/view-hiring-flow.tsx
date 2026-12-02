'use client';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye } from 'lucide-react';
import type {
  HiringFlow,
  HiringFlowStage,
  HiringFlowLevel,
  HiringStageType
} from '@/types/hiring-flow';
import { stageConfigAsLevels } from '@/types/hiring-flow';
import { cn } from '@/lib/utils';
import { HiringFlowStepper } from './hiring-flow-stepper';

interface ViewHiringFlowProps {
  hiringFlow: HiringFlow;
  className?: string;
}

const stageColors = {
  SOURCING: {
    bg: 'bg-blue-500',
    text: 'text-blue-500',
    border: 'border-l-blue-500',
    light: 'bg-blue-50'
  },
  SCREENING: {
    bg: 'bg-amber-500',
    text: 'text-amber-500',
    border: 'border-l-amber-500',
    light: 'bg-amber-50'
  },
  ASSESSMENT: {
    bg: 'bg-violet-500',
    text: 'text-violet-500',
    border: 'border-l-violet-500',
    light: 'bg-violet-50'
  },
  INTERVIEW: {
    bg: 'bg-emerald-500',
    text: 'text-emerald-500',
    border: 'border-l-emerald-500',
    light: 'bg-emerald-50'
  },
  OFFER: {
    bg: 'bg-orange-500',
    text: 'text-orange-500',
    border: 'border-l-orange-500',
    light: 'bg-orange-50'
  },
  HIRING: {
    bg: 'bg-rose-500',
    text: 'text-rose-500',
    border: 'border-l-rose-500',
    light: 'bg-rose-50'
  }
};

function HiringFlowOverview({ stages }: { stages: HiringFlowStage[] }) {
  const sortedStages = [...stages].sort((a, b) => a.stageOrder - b.stageOrder);

  return (
    <div className='flex flex-wrap items-center justify-center gap-2'>
      {sortedStages.map((stage, index) => (
        <div key={stage.id || index} className='flex items-center'>
          <div className='flex flex-col items-center gap-1'>
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold text-white shadow-sm',
                stageColors[stage.stageType as keyof typeof stageColors]?.bg ||
                  'bg-gray-500'
              )}
            >
              {index + 1}
            </div>
            <span className='max-w-16 truncate text-center text-xs'>
              {stage.stageName}
            </span>
          </div>
          {index < sortedStages.length - 1 && (
            <div className='bg-muted mx-2 mt-[-20px] h-[2px] w-8' />
          )}
        </div>
      ))}
    </div>
  );
}

function HiringFlowLevels({
  levels,
  stageType
}: {
  levels: HiringFlowLevel[];
  stageType: HiringStageType;
}) {
  const sortedLevels = [...levels].sort((a, b) => a.levelOrder - b.levelOrder);
  const stageColor =
    stageColors[stageType as keyof typeof stageColors] || stageColors.SCREENING;

  return (
    <div className='space-y-3'>
      {sortedLevels.map((level, levelIndex) => (
        <Card
          key={level.id || levelIndex}
          className={cn('border-l-4 shadow-sm', stageColor.border)}
        >
          <CardContent className='p-4'>
            <div className='flex items-start justify-between'>
              <div className='min-w-0 flex-1'>
                <div className='mb-2 flex items-center gap-2'>
                  <h4 className='font-medium'>{level.levelName}</h4>
                  <Badge variant='secondary' className='text-xs'>
                    {level.levelStatus}
                  </Badge>
                </div>
                <p className='text-muted-foreground mb-3 text-sm'>
                  {level.levelDescription}
                </p>
                <div className='flex flex-wrap gap-1'>
                  {level.screeningStageOption && (
                    <Badge variant='outline' className='text-xs'>
                      {level.screeningStageOption}
                    </Badge>
                  )}
                  {level.interviewStageOption && (
                    <Badge variant='outline' className='text-xs'>
                      {level.interviewStageOption}
                    </Badge>
                  )}
                  {level.assessmentStageOption && (
                    <Badge variant='outline' className='text-xs'>
                      {level.assessmentStageOption}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function HiringFlowStages({ stages }: { stages: HiringFlowStage[] }) {
  const sortedStages = [...stages].sort((a, b) => a.stageOrder - b.stageOrder);

  return (
    <div className='space-y-8'>
      {sortedStages.map((stage, stageIndex) => (
        <div key={stage.id || stageIndex} className='relative'>
          <div className='flex items-start gap-6'>
            <div className='flex flex-col items-center'>
              <div
                className={cn(
                  'flex h-14 w-14 items-center justify-center rounded-full font-semibold text-white shadow-sm',
                  stageColors[stage.stageType as keyof typeof stageColors]
                    ?.bg || 'bg-gray-500'
                )}
              >
                {stageIndex + 1}
              </div>
              {stageIndex < sortedStages.length - 1 && (
                <div className='bg-muted mt-2 h-24 w-[2px] rounded-full' />
              )}
            </div>

            <div className='min-w-0 flex-1'>
              <div className='mb-4'>
                <h3
                  className={cn(
                    'text-lg font-semibold',
                    stageColors[stage.stageType as keyof typeof stageColors]
                      ?.text || 'text-gray-500'
                  )}
                >
                  {stage.stageName}
                </h3>
                <p className='text-muted-foreground mt-1 text-sm capitalize'>
                  {stage.stageType.replace('_', ' ').toLowerCase()}
                </p>
              </div>

              <div className='pl-2'>
                <HiringFlowLevels
                  levels={stageConfigAsLevels(stage)}
                  stageType={stage.stageType}
                />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ViewHiringFlow({ hiringFlow, className }: ViewHiringFlowProps) {
  return (
    <div
      className={cn('flex flex-1 flex-col gap-6 overflow-hidden', className)}
    >
      <div className='flex items-center justify-center'>
        <HiringFlowStepper stages={hiringFlow.hiringFlowStages} size='lg' />
      </div>

    </div>
  );
}
