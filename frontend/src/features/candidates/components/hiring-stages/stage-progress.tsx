import { Progress } from '@/components/ui/progress';

interface StageProgressProps {
  progress: number;
  queueId: number;
  isConnected: boolean;
  stageLabel: string;
}

export function StageProgress({
  progress,
  queueId,
  isConnected,
  stageLabel
}: StageProgressProps) {
  if (!isConnected) return null;

  return (
    <div className='mt-4 space-y-2'>
      <div className='flex items-center justify-between text-xs'>
        <span className='text-muted-foreground'>
          Processing {stageLabel}... (Queue: {queueId})
        </span>
        <span className='font-medium'>{progress}%</span>
      </div>
      <Progress value={progress} className='h-1' />
    </div>
  );
}
