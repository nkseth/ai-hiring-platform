'use server';

import { revalidateTag } from 'next/cache';
import { authGet, authPost } from '../api';

// Response type for consistent return values
type ActionResponse<T = any> = {
  success?: boolean;
  data?: T;
  message?: string;
  error?: boolean | string;
};

// Bulk Action Types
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

export type EligibilityStatus =
  | 'ELIGIBLE'
  | 'ELIGIBLE_RESCHEDULE'
  | 'INELIGIBLE'
  | 'WARNING';

// Filter Criteria for rule-based selection
export interface FilterCriteria {
  currentStage?: string;
  stageStatus?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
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
  | ExportDataConfig
  | ArchiveCandidatesConfig;

// Create Bulk Action Request
export interface CreateBulkActionRequest {
  name: string;
  jobId: number;
  actionType: BulkActionType;
  candidateIds?: number[];
  filterCriteria?: FilterCriteria;
  actionConfig: ActionConfig;
}

// Bulk Action Response
export interface BulkActionResponse {
  id: number;
  name: string;
  actionType: BulkActionType;
  status: BulkActionStatus;
  totalCount: number;
  processedCount: number;
  successCount: number;
  failedCount: number;
  progress?: number;
  bullJobId?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  jobId?: number;
  jobTitle?: string;
  errors?: Array<{
    candidateId: number;
    error: string;
    timestamp: string;
  }>;
}

// Preview Response
export interface PreviewCandidate {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  currentStage: string;
  stageStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  stageScore: number | null;
  appliedAt: string;
  hasInProgressLevel: boolean;
  assessmentCandidateId: number | null;
  selected: boolean;
  eligibilityStatus: EligibilityStatus;
  eligibilityReasons: string[];
  scheduledScreening?: Array<{
    attemptId: number;
    status: 'SCHEDULED' | 'IN_PROGRESS';
    scheduledAt: string;
  }>;
}

export interface PreviewResponse {
  totalCount: number;
  eligibleCount: number;
  ineligibleCount: number;
  candidateCount?: number; // legacy support
  candidates: PreviewCandidate[];
  warnings: Array<{
    candidateId: number;
    message: string;
  }>;
  actionRequirements: {
    actionType: BulkActionType;
    requiredFields: string[];
    requiredStage?: string;
    requiredStageStatus?: string;
  };
}

/**
 * Build the export URL for downloading candidate CSV
 * Returns the full URL so the client can fetch() it directly with an auth header
 */
export const getExportUrl = async (params: {
  jobId: number;
  candidateIds?: number[];
  filterCriteria?: FilterCriteria;
}): Promise<string> => {
  const apiBaseUrl =
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
  const urlParams = new URLSearchParams({
    jobId: String(params.jobId)
  });

  if (params.candidateIds && params.candidateIds.length > 0) {
    urlParams.set('candidateIds', params.candidateIds.join(','));
  }

  if (params.filterCriteria) {
    if (params.filterCriteria.currentStage) {
      urlParams.set('currentStage', params.filterCriteria.currentStage);
    }
    if (params.filterCriteria.stageStatus) {
      urlParams.set('stageStatus', params.filterCriteria.stageStatus);
    }
    if (params.filterCriteria.appliedAfter) {
      urlParams.set('appliedAfter', params.filterCriteria.appliedAfter);
    }
    if (params.filterCriteria.appliedBefore) {
      urlParams.set('appliedBefore', params.filterCriteria.appliedBefore);
    }
  }

  return `${apiBaseUrl}/bulk-actions/export?${urlParams.toString()}`;
};

/**
 * Create a new bulk action
 */
export const createBulkAction = async (
  data: CreateBulkActionRequest
): Promise<ActionResponse<BulkActionResponse>> => {
  try {
    const res = await authPost('/bulk-actions', data);

    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to create bulk action'
      };
    }

    revalidateTag('getCandidates');
    revalidateTag('getBulkActions');

    return {
      success: true,
      data: res.data,
      message: 'Bulk action created successfully'
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

/**
 * Get bulk action status by ID
 */
export const getBulkAction = async (
  bulkActionId: number
): Promise<ActionResponse<BulkActionResponse>> => {
  try {
    const res = await authGet(`/bulk-actions/${bulkActionId}`);

    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch bulk action'
      };
    }

    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

/**
 * List bulk actions — optionally scoped to a job
 */
export const listBulkActions = async (
  filters: {
    jobId?: number;
    status?: BulkActionStatus;
    actionType?: BulkActionType;
    search?: string;
    page?: number;
    limit?: number;
  } = {}
): Promise<ActionResponse<{ items: BulkActionResponse[]; total: number }>> => {
  try {
    const { jobId, status, actionType, search, page = 1, limit = 10 } = filters;

    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit)
    });

    if (jobId) {
      params.append('jobId', String(jobId));
    }
    if (status) {
      params.append('status', status);
    }
    if (actionType) {
      params.append('actionType', actionType);
    }
    if (search) {
      params.append('search', search);
    }

    const res = await authGet(
      `/bulk-actions?${params.toString()}`,
      'getBulkActions'
    );

    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch bulk actions'
      };
    }

    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

/**
 * Cancel a bulk action in progress
 */
export const cancelBulkAction = async (
  bulkActionId: number
): Promise<ActionResponse> => {
  try {
    const res = await authPost(`/bulk-actions/${bulkActionId}/cancel`, {});

    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to cancel bulk action'
      };
    }

    revalidateTag('getBulkActions');

    return {
      success: true,
      message: 'Bulk action cancelled successfully'
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

/**
 * Preview candidates matching filter criteria (dry run)
 */
export const previewBulkAction = async (
  jobId: number,
  filterCriteria: FilterCriteria,
  actionType?: BulkActionType,
  candidateIds?: number[],
  actionConfig?: ActionConfig
): Promise<ActionResponse<PreviewResponse>> => {
  try {
    const res = await authPost('/bulk-actions/preview', {
      jobId,
      filterCriteria,
      actionType,
      candidateIds,
      actionConfig
    });

    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to preview bulk action'
      };
    }

    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};
