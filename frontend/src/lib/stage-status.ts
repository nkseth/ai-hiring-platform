import type { StageStatus } from '@/types/candidate';

// Plain-language labels for HR users; raw codes (e.g. LEVEL_FAILED_MAX_ATTEMPTS) never reach the UI.
const LABELS: Record<string, string> = {
  NOT_STARTED: 'Not started',
  IN_PROGRESS: 'In progress',
  PROCESSING: 'Being analysed',
  RETRYING: 'Retrying automatically',
  COMPLETED: 'Completed',
  SKIPPED: 'Skipped',
  CANCELED: 'Canceled',
  REJECTED: 'Rejected',
  FAILED: 'Failed',
  LEVEL_FAILED: 'Did not pass this step',
  LEVEL_FAILED_MAX_ATTEMPTS: 'Did not pass — no attempts left',
  STAGE_FAILED: 'Did not pass this stage',
  STAGE_FAILED_MAX_ATTEMPTS: 'Did not pass — no attempts left',
  CANDIDATE_FAILED: 'Candidate did not pass',
  CANDIDATE_FAILED_MAX_ATTEMPTS: 'Candidate did not pass — no attempts left',
  QUEUE_FAILED: 'Processing error',
  DUPLICATE: 'Duplicate candidate',
  QUEUE_DUPLICATE: 'Duplicate candidate'
};

export const stageStatusLabel = (status?: StageStatus | string | null): string => {
  if (!status) return 'Not started';
  const s = status.trim().toUpperCase();
  return (
    LABELS[s] ?? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ')
  );
};
