import type { Attempt, Candidate, LevelProgressItem, StageProgressItem } from '@/types/candidate';

export function asLevelProgressItems(stage?: {
  id: number;
  name: string;
  description?: string;
  stageType: StageProgressItem['stageType'] | string;
  status: StageProgressItem['status'] | string;
  startedAt?: string | null;
  completedAt?: string | null;
  stageScore?: string | number | null;
  attempts?: Attempt[];
  levelProgressItems?: LevelProgressItem[];
} | null): LevelProgressItem[] {
  if (!stage) return [];
  if (stage.levelProgressItems && stage.levelProgressItems.length > 0) {
    return stage.levelProgressItems;
  }
  return [{
    id: stage.id,
    name: stage.name,
    description: stage.description || '',
    stageType: stage.stageType as LevelProgressItem['stageType'],
    status: stage.status as LevelProgressItem['status'],
    startedAt: stage.startedAt ?? null,
    completedAt: stage.completedAt ?? null,
    levelScore: stage.stageScore != null ? String(stage.stageScore) : null,
    attempts: stage.attempts || [],
  }];
}

export function getProcessingStageInfo(candidate: Candidate) {
  // Find the stage that's currently in processing
  const processingStage = candidate.candidateProgress?.stageProgressItems?.find(
    (item) => item.status === 'IN_PROGRESS'
  );

  // If there's a processing stage, find the latest attempt with a queue ID
  let latestQueueId: number | null = null;

  if (processingStage) {
    for (const level of asLevelProgressItems(processingStage)) {
      const latestAttempt = level.attempts
        ?.filter((attempt) => attempt.queueId)
        .sort((a, b) => {
          const dateA = a.startedAt ? new Date(a.startedAt).getTime() : 0;
          const dateB = b.startedAt ? new Date(b.startedAt).getTime() : 0;
          return dateB - dateA;
        })[0];

      if (latestAttempt?.queueId) {
        latestQueueId = latestAttempt.queueId;
        break;
      }
    }
  }

  return { processingStage, latestQueueId };
}

export function hasProcessingStage(candidate: Candidate): boolean {
  return !!candidate.candidateProgress?.stageProgressItems?.some(
    (item) => item.status === 'IN_PROGRESS'
  );
}
