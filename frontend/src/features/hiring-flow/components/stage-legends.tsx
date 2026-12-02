'use client';

export enum HiringStageType {
  SOURCING = 'SOURCING',
  SCREENING = 'SCREENING',
  ASSESSMENT = 'ASSESSMENT',
  INTERVIEW = 'INTERVIEW',
  OFFER = 'OFFER',
  HIRING = 'HIRING'
}

const stageColors = {
  [HiringStageType.SOURCING]: 'bg-blue-500',
  [HiringStageType.SCREENING]: 'bg-amber-500',
  [HiringStageType.ASSESSMENT]: 'bg-violet-500',
  [HiringStageType.INTERVIEW]: 'bg-emerald-500',
  [HiringStageType.OFFER]: 'bg-orange-500',
  [HiringStageType.HIRING]: 'bg-rose-500'
};

const stageLabels = {
  [HiringStageType.SOURCING]: 'Sourcing',
  [HiringStageType.SCREENING]: 'Screening',
  [HiringStageType.ASSESSMENT]: 'Assessment',
  [HiringStageType.INTERVIEW]: 'Interview',
  [HiringStageType.OFFER]: 'Offer',
  [HiringStageType.HIRING]: 'Hiring'
};

export function StageLegend() {
  return (
    <div className='flex items-center gap-3'>
      <span className='text-muted-foreground text-sm font-medium'>Stages:</span>
      <div className='flex items-center gap-2'>
        {Object.entries(stageColors).map(([stageType, color]) => (
          <div key={stageType} className='flex items-center gap-1'>
            <div className={`h-3 w-3 rounded-full ${color}`} />
            <span className='text-muted-foreground text-xs'>
              {stageLabels[stageType as HiringStageType]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export { stageColors, stageLabels };
