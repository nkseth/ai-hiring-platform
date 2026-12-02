import { HiringStageType } from '@/types/hiring-flow';

// Bulk Action Types matching backend API
export type BulkActionType =
  | 'ADVANCE_STAGE'
  | 'SEND_NOTIFICATION'
  | 'SCHEDULE_SCREENING_CALL'
  | 'CANCEL_SCREENING_CALL'
  | 'RESCHEDULE_SCREENING_CALL'
  | 'SCHEDULE_INTERVIEW'
  | 'ADD_TO_ASSESSMENT'
  | 'EXPORT_DATA'
  | 'ARCHIVE_CANDIDATES';

export type BulkActionStatus =
  | 'PENDING'
  | 'QUEUED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type StageStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';

export type EligibilityStatus =
  | 'ELIGIBLE'
  | 'ELIGIBLE_RESCHEDULE'
  | 'INELIGIBLE'
  | 'WARNING';

// Filter Criteria for rule-based selection
export interface FilterCriteria {
  currentStage?: HiringStageType;
  stageStatus?: StageStatus;
  stageScoreMin?: number;
  stageScoreMax?: number;
  appliedAfter?: string;
  appliedBefore?: string;
  hasPhone?: boolean;
  hasEmail?: boolean;
  hasAssessment?: boolean;
}

// Action Configurations
export interface AdvanceStageConfig {
  skip?: boolean;
  feedbackNotes?: string;
  stageScore?: number;
}

export interface SendNotificationConfig {
  subject: string;
  body: string;
}

export interface ScheduleInterviewConfig {
  interviewType: string;
  duration?: number;
  slots: Array<{ startTime: string; endTime: string }>;
  participantEmails?: string[];
}

export interface ScheduleScreeningCallConfig {
  minScore?: number;
  scheduledAt?: string;
  priority?: number;
  forceImmediate?: boolean;
}

export interface CancelScreeningCallConfig {
  reason?: string;
}

export interface RescheduleScreeningCallConfig {
  scheduledDateTime: string;
  reason?: string;
  urgencyLevel?: 'low' | 'medium' | 'high';
}

export interface AddToAssessmentConfig {
  useJobAssessment?: boolean;
  assessmentId?: number;
  sendInvitation?: boolean;
  minScore?: number;
}

export interface ExportDataConfig {
  fields?: string[];
}

export interface ArchiveCandidatesConfig {
  reason?: string;
}

export type ActionConfig =
  | AdvanceStageConfig
  | SendNotificationConfig
  | ScheduleInterviewConfig
  | ScheduleScreeningCallConfig
  | CancelScreeningCallConfig
  | RescheduleScreeningCallConfig
  | AddToAssessmentConfig
  | ArchiveCandidatesConfig;

// Preview Candidate Info
export interface ScheduledScreening {
  attemptId: number;
  status: 'SCHEDULED' | 'IN_PROGRESS';
  scheduledAt: string;
}

export interface PreviewCandidate {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  currentStage: string;
  stageStatus: StageStatus;
  stageScore: number | null;
  appliedAt: string;
  hasInProgressLevel: boolean;
  assessmentCandidateId: number | null;
  selected: boolean;
  eligibilityStatus: EligibilityStatus;
  eligibilityReasons: string[];
  scheduledScreening?: ScheduledScreening[];
}

// Preview Response
export interface PreviewResponse {
  totalCount: number;
  eligibleCount: number;
  eligibleNewCount?: number;
  eligibleRescheduleCount?: number;
  ineligibleCount: number;
  candidates: PreviewCandidate[];
  warnings: Array<{
    candidateId: number;
    message: string;
  }>;
  actionRequirements: {
    actionType: BulkActionType;
    requiredFields: string[];
    requiredStage?: string;
    requiredStageStatus?: StageStatus;
    requireScheduledScreening?: boolean;
  };
}

// Bulk Action Request
export interface BulkActionRequest {
  name: string;
  jobId: number;
  actionType: BulkActionType;
  candidateIds?: number[];
  filterCriteria?: FilterCriteria;
  actionConfig: ActionConfig;
}

// UI Action Options
export const BULK_ACTION_OPTIONS = [
  {
    value: 'ADVANCE_STAGE' as const,
    label: 'Advance Stage',
    description: 'Move candidates to the next stage',
    icon: 'ArrowRight',
    color: 'green'
  },
  {
    value: 'SCHEDULE_SCREENING_CALL' as const,
    label: 'Schedule Screening Call',
    description: 'Bulk schedule AI screening calls',
    icon: 'Phone',
    color: 'cyan'
  },
  {
    value: 'CANCEL_SCREENING_CALL' as const,
    label: 'Cancel Screening Call',
    description: 'Cancel scheduled screening calls',
    icon: 'PhoneOff',
    color: 'red'
  },
  {
    value: 'RESCHEDULE_SCREENING_CALL' as const,
    label: 'Reschedule Screening Call',
    description: 'Reschedule existing screening calls',
    icon: 'PhoneForwarded',
    color: 'teal'
  },
  {
    value: 'ADD_TO_ASSESSMENT' as const,
    label: 'Add to Assessment',
    description: 'Add candidates to assessment stage',
    icon: 'ClipboardCheck',
    color: 'amber'
  },
  {
    value: 'ARCHIVE_CANDIDATES' as const,
    label: 'Archive',
    description: 'Archive candidates from the process',
    icon: 'Archive',
    color: 'slate'
  },
  {
    value: 'SEND_NOTIFICATION' as const,
    label: 'Send Notification',
    description: 'Send email to candidates',
    icon: 'Mail',
    color: 'blue'
  },
  {
    value: 'EXPORT_DATA' as const,
    label: 'Export Data',
    description: 'Export candidate data to CSV',
    icon: 'Download',
    color: 'purple'
  }
] as const;

export const HIRING_STAGES = [
  { label: 'Sourcing', value: HiringStageType.SOURCING, order: 1 },
  { label: 'Screening', value: HiringStageType.SCREENING, order: 2 },
  { label: 'Assessment', value: HiringStageType.ASSESSMENT, order: 3 },
  { label: 'Interview', value: HiringStageType.INTERVIEW, order: 4 },
  { label: 'Offer', value: HiringStageType.OFFER, order: 5 },
  { label: 'Hiring', value: HiringStageType.HIRING, order: 6 }
] as const;

export const STAGE_STATUS_OPTIONS = [
  { label: 'Pending', value: 'PENDING' as const },
  { label: 'In Progress', value: 'IN_PROGRESS' as const },
  { label: 'Completed', value: 'COMPLETED' as const },
  { label: 'Failed', value: 'FAILED' as const }
] as const;
