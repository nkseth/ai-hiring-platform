import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { StageStatus } from '@/types/candidate';
import { stageStatusLabel } from '@/lib/stage-status';

interface StageStatusBadgeProps {
  status: StageStatus;
  className?: string;
}

export function StageStatusBadge({ status, className }: StageStatusBadgeProps) {
  const getVariant = () => {
    switch (status) {
      case 'COMPLETED':
        return 'default';
      case 'IN_PROGRESS':
      case 'PROCESSING':
        return 'secondary';
      case 'RETRYING':
        return 'secondary'; // Use same styling as IN_PROGRESS but could be customized
      case 'FAILED':
      case 'REJECTED':
      case 'LEVEL_FAILED':
      case 'LEVEL_FAILED_MAX_ATTEMPTS':
      case 'STAGE_FAILED':
      case 'STAGE_FAILED_MAX_ATTEMPTS':
      case 'CANDIDATE_FAILED':
      case 'CANDIDATE_FAILED_MAX_ATTEMPTS':
      case 'QUEUE_FAILED':
        return 'destructive';
      case 'DUPLICATE':
      case 'QUEUE_DUPLICATE':
        return 'destructive'; // Orange-ish for duplicates, using destructive as closest
      case 'SKIPPED':
      case 'CANCELED':
        return 'outline';
      default:
        return 'outline';
    }
  };

  return (
    <Badge variant={getVariant()} className={cn(className)}>
      {stageStatusLabel(status)}
    </Badge>
  );
}
