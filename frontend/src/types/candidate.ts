export type StageStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'SCHEDULED'
  | 'RESCHEDULED'
  | 'COMPLETED'
  | 'SKIPPED'
  | 'FAILED'
  | 'RETRYING'
  | 'CANCELED'
  | 'REJECTED'
  // Processing status
  | 'PROCESSING'
  // Duplicate detection
  | 'DUPLICATE'
  // Level failures
  | 'LEVEL_FAILED'
  | 'LEVEL_FAILED_MAX_ATTEMPTS'
  // Stage failures
  | 'STAGE_FAILED'
  | 'STAGE_FAILED_MAX_ATTEMPTS'
  // Candidate failures
  | 'CANDIDATE_FAILED'
  | 'CANDIDATE_FAILED_MAX_ATTEMPTS'
  // Queue failures
  | 'QUEUE_FAILED'
  | 'QUEUE_DUPLICATE';

export type StageType =
  | 'SOURCING'
  | 'SCREENING'
  | 'ASSESSMENT'
  | 'INTERVIEW'
  | 'OFFER'
  | 'HIRING';

export interface ProcessingStatusEvent {
  queueId: number;
  status: string;
  bullJobStatus?: string;
  progress: number;
  candidateId?: number;
  message?: string;
  attachment?: {
    id: number;
    name: string;
  };
  createdAt?: string;
  startedAt?: string;
  completedAt?: string;
  metadata?: Record<string, any>;
}

export interface Attempt {
  id: number;
  status: StageStatus;
  queueId: number;
  startedAt: string | null;
  timeSpentSeconds: number | null;
  attemptScore: string | null;
  summaryFeedback: string | null;
  feedbackVisibility: string;
  completedAt: string | null;
  processedData?: Record<string, any>;
}

export interface LevelProgressItem {
  id: number;
  name: string;
  description: string;
  stageType: StageType;
  status: StageStatus;
  startedAt: string | null;
  completedAt: string | null;
  levelScore: string | null;
  attempts: Attempt[];
}

export interface StageProgressItem {
  id: number;
  name: string;
  description: string;
  stageType: StageType;
  status: StageStatus;
  startedAt: string | null;
  completedAt: string | null;
  stageScore: string | null;
  attempts?: Attempt[];
  levelProgressItems?: LevelProgressItem[];
}

export interface CandidateProgress {
  id: number;
  jobUserId: number;
  hiringFlowId: number;
  currentStageId: number;
  status: StageStatus;
  startedAt: string;
  completedAt: string | null;
  rejectionReason: string | null;
  overallScore: string;
  feedbackVisibility: string;
  createdAt: string;
  updatedAt: string;
  stageProgressItems: StageProgressItem[];
}

export interface Candidate {
  id: number;
  jobId: number;
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  skills: string | null;
  education: string | null;
  currentCompany: string | null;
  currentPosition: string | null;
  experience: number | null;
  expectedSalary: number | null;
  resume: string | null;
  stageStatus: string;
  riskStatus: string | null;
  jobFitScore: number | null;
  jobFitReason: string | null;
  overAllScore: number | null;
  createdBy: number;
  currentStage: string;
  currentStageUpdatedAt: string;
  currentStageIndex: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  organizationId: number;
  candidateProgress?: CandidateProgress;
  assessmentCandidateId: number | null;
}
