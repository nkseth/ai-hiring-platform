'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { authDelete, authGet, authPost, authPatch } from '../api';
import { parseTimestampRangeToParams } from '../format';
import type {
  ResumeUploadActionResponse,
  ResumeUploadConfirmPayload,
  ResumeUploadMetadata,
  ResumeUploadPresignData
} from '../resume-upload';

// Response type for consistent return values
type ActionResponse<T = any> = {
  success?: boolean;
  data?: T;
  message?: string;
  error?: boolean | string;
};

type CandidateResumeConfirmResponse = {
  processingId?: string | number;
  status?: string;
  candidateId?: string | number;
  [key: string]: any;
};

// Stage filter interface matching backend format
interface StageFilter {
  hiringStage: string;
  status: string;
  minStageScore?: number;
}

// Questionnaire filter interface matching backend format
interface QuestionnaireFilter {
  questionId: number;
  expectedAnswer: string | string[];
}

// Candidate API functions
export const getCandidates = async (
  jobId: number,
  filters: {
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
    // Global filters
    riskStatus?: string;
    overallScore?: number;
    appliedDateFrom?: string;
    appliedDateTo?: string;
    appliedDate?: string;
    // Advanced filters
    stageFilters?: StageFilter[];
    questionnaireFilters?: QuestionnaireFilter[];
    // Legacy/other filters
    includeProgress?: boolean;
    includeProcessedData?: boolean;
    [key: string]: any;
  } = {}
): Promise<ActionResponse> => {
  try {
    const {
      page = 1,
      pageSize = 10,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      // Global filters
      riskStatus,
      overallScore,
      appliedDateFrom,
      appliedDateTo,
      appliedDate,
      // Advanced filters
      stageFilters,
      questionnaireFilters,
      // Other options
      includeProgress,
      includeProcessedData,
      ...otherFilters
    } = filters;

    // Validate pagination parameters
    const validPage = Math.max(1, page);
    const validPageSize = Math.min(100, Math.max(1, pageSize));

    // Parse applied date range if needed
    let finalAppliedDateFrom = appliedDateFrom;
    let finalAppliedDateTo = appliedDateTo;

    if (!appliedDateFrom && !appliedDateTo && appliedDate?.includes(',')) {
      const rangeParams = parseTimestampRangeToParams(
        appliedDate,
        'appliedDateFrom',
        'appliedDateTo'
      );
      finalAppliedDateFrom = rangeParams.appliedDateFrom;
      finalAppliedDateTo = rangeParams.appliedDateTo;
    }

    // Build POST body with all filters
    const requestBody: any = {
      page: validPage,
      limit: validPageSize,
      sortBy,
      sortOrder
    };

    // Add global filters
    if (search?.trim()) {
      requestBody.search = search.trim();
    }

    if (riskStatus?.trim()) {
      requestBody.riskStatus = riskStatus.trim();
    }

    if (overallScore !== undefined && overallScore !== null) {
      requestBody.overallScore = overallScore;
    }

    if (finalAppliedDateFrom?.trim()) {
      requestBody.appliedDateFrom = finalAppliedDateFrom.trim();
    }

    if (finalAppliedDateTo?.trim()) {
      requestBody.appliedDateTo = finalAppliedDateTo.trim();
    }

    // Add advanced filters
    if (stageFilters && stageFilters.length > 0) {
      // Filter out empty stage filters
      const validStageFilters = stageFilters.filter(
        (filter) => filter.hiringStage && filter.status
      );
      if (validStageFilters.length > 0) {
        requestBody.stageFilters = validStageFilters;
      }
    }

    if (questionnaireFilters && questionnaireFilters.length > 0) {
      // Filter out empty questionnaire filters
      const validQuestionnaireFilters = questionnaireFilters.filter(
        (filter) => filter.questionId && filter.expectedAnswer
      );
      if (validQuestionnaireFilters.length > 0) {
        requestBody.questionnaireFilters = validQuestionnaireFilters;
      }
    }

    // Add other options
    if (includeProgress !== undefined) {
      requestBody.includeProgress = includeProgress;
    }

    if (includeProcessedData !== undefined) {
      requestBody.includeProcessedData = includeProcessedData;
    }

    // Add any other dynamic filters that weren't explicitly handled
    Object.keys(otherFilters).forEach((key) => {
      const value = otherFilters[key];
      if (value !== undefined && value !== null && value !== '') {
        requestBody[key] = value;
      }
    });

    // Make POST request with all data in body (no query params)
    const url = `/candidates/jobs/${jobId}/candidates/filter`;
    const res = await authPost(url, requestBody);

    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch candidates'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: true,
      message: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const addCandidate = async (jobId: string, candidateData: any): Promise<ActionResponse> => {
  try {
    const res = await authPost(
      `/candidates/jobs/${jobId}/candidates`,
      candidateData
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to add candidate'
      };
    }
    revalidatePath('/dashboard');
    return {
      success: true,
      data: res.data,
      message: 'Candidate added successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const presignCandidateResumeUpload = async (
  jobId: string,
  payload: ResumeUploadMetadata
): Promise<ResumeUploadActionResponse<ResumeUploadPresignData>> => {
  try {
    const res = await authPost(
      `/candidates/jobs/${jobId}/candidates/resume/presign`,
      payload
    );

    if (res.error) {
      return {
        success: false,
        error: String(res.message || 'Failed to prepare resume upload')
      };
    }

    return {
      success: true,
      data: res.data as ResumeUploadPresignData
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to prepare resume upload'
    };
  }
};

export const confirmCandidateResumeUpload = async (
  jobId: string,
  payload: ResumeUploadConfirmPayload
): Promise<ResumeUploadActionResponse<CandidateResumeConfirmResponse>> => {
  try {
    const res = await authPost(
      `/candidates/jobs/${jobId}/candidates/resume/confirm`,
      payload
    );

    if (res.error) {
      return {
        success: false,
        error: String(res.message || 'Failed to confirm resume upload')
      };
    }

    revalidatePath('/dashboard');

    return {
      success: true,
      data: res.data as CandidateResumeConfirmResponse,
      message: 'Resume uploaded and processing started'
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to confirm resume upload'
    };
  }
};

export const checkResumeProcessing = async (processingId: string | null): Promise<ActionResponse> => {
  try {
    if (!processingId) {
      return {
        success: false,
        error: 'Processing ID is required to check resume processing status'
      };
    }
    const res = await authGet(`/candidates/resume-processing/${processingId}`);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to check resume processing status'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const processingStatus = async (queueId: number | null): Promise<ActionResponse> => {
  try {
    if (!queueId) {
      return {
        success: false,
        error: 'Queue ID is required to check processing status'
      };
    }
    const res = await authGet(`/candidates/processing/${queueId}`);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to get processing status'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const getCandidate = async (candidateId: number | null): Promise<ActionResponse> => {
  try {
    const res = await authGet(`/candidates/${candidateId}`);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch candidate'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const getCandidateStageAttempts = async (stageId: number | null): Promise<ActionResponse> => {
  try {
    const res = await authGet(`/candidates/stage/${stageId}/levels`);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch candidate'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};
export const revalidateTagFetch = async (tag: string) => {
  revalidateTag(tag);
};


export const moveCandidateForward = async (
  candidateId: string,
  feedbackNotes?: string,
  stageScore?: number
): Promise<ActionResponse> => {
  try {
    const payload = {
      skip: true,
      ...(feedbackNotes && { feedbackNotes }),
      ...(stageScore && { stageScore })
    };
    const res = await authPost(`/candidates/${candidateId}/advance`, payload);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to move candidate forward'
      };
    }
    revalidateTagFetch('getCandidates');
    return {
      success: true,
      data: res.data,
      message: 'Candidate moved forward successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const startScreening = async (candidateId: string): Promise<ActionResponse> => {
  try {
    const res = await authPost(
      `/candidates/screening/${candidateId}/calls/initialize`,
      {}
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to start screening'
      };
    }
    revalidateTagFetch('getCandidates');
    return {
      success: true,
      data: res.data,
      message: 'Screening started successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const deleteCandidate = async (candidateId: string): Promise<ActionResponse> => {
  try {
    const res = await authDelete(`/candidates/${candidateId}`, {});
    if (res.error) {
      // Handle Not Found error gracefully
      if (
        res.message === 'Not Found' ||
        res.message === '{"detail":"Not Found"}'
      ) {
        return { success: false, error: true, message: 'Candidate not found' };
      }
      return {
        success: false,
        error: res.message || 'Failed to delete candidate'
      };
    }
    revalidateTagFetch('getCandidates');
    // DON'T call res.json() on 204 responses - it throws an error!
    // Just return success
    return {
      success: true,
      message: 'Candidate deleted successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const startAssessment = async (data: { candidateId: string }): Promise<ActionResponse> => {
  try {
    const res = await authPost('/candidates/assessments/add-candidate', data);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to start assessment'
      };
    }
    revalidateTagFetch('getCandidates');
    return {
      success: true,
      data: res.data,
      message: 'Assessment started successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const getCandidateStats = async (jobId: number): Promise<ActionResponse> => {
  try {
    const res = await authGet(`/candidates/jobs/${jobId}/candidate-stats`);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch candidate stats'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

// Update candidate contact information
export const updateCandidate = async (
  candidateId: number,
  data: {
    email?: string;
    phone?: string;
    jobId: number;
  }
): Promise<ActionResponse> => {
  try {
    const res = await authPatch(`/candidates/${candidateId}/contact`, data);

    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to update candidate contact information'
      };
    }

    // Revalidate the candidate data
    revalidateTag(`candidate/${candidateId}`);
    revalidatePath('/dashboard/jobs/[jobId]/candidates', 'page');

    return {
      success: true,
      data: res.data,
      message: 'Candidate contact information updated successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update candidate contact information'
    };
  }
};


export const markOfferComplete = async (
  candidateId: string,
  data: any
): Promise<ActionResponse> => {
  try {
    const res = await authPost(
      `/candidates/${candidateId}/offer/complete`,
      data
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to mark offer as complete'
      };
    }
    revalidateTagFetch('getCandidates');
    return {
      success: true,
      data: res.data,
      message: res.message || 'Offer marked as sent successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
}

export const viewCandidateResume = async (
  candidateId: string
): Promise<ActionResponse> => {
  try {
    const res = await authGet(
      `/candidates/${candidateId}/resume`
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to get resume view URL'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
}

export const getCandidateResponses = async (
  jobId: string,
  candidateId: string
): Promise<ActionResponse> => {
  try {
    const res = await authGet(
      `/jobs/${jobId}/candidates/${candidateId}/responses`
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch candidate responses'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
}

export const getCandidateScreeningTranscript = async (
  levelAttemptId: string
): Promise<ActionResponse> => {
  try {
    const res = await authGet(
      `/candidates/screenings/attempt/${levelAttemptId}/transcript`
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch candidate transcript'
      };
    }
    return {
      success: true,
      data: res.data?.data || res.data
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const getCandidateScreeningRecording = async (
  levelAttemptId: string
): Promise<ActionResponse> => {
  try {
    const res = await authGet(
      `/candidates/screenings/attempt/${levelAttemptId}/recording`
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch screening recording'
      };
    }
    return {
      success: true,
      data: res.data?.data || res.data
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const getCandidateInterviewTranscript = async (
  levelAttemptId: string
): Promise<ActionResponse> => {
  try {
    const res = await authGet(
      `/candidates/interview/attempt/${levelAttemptId}/transcript`
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch candidate transcript'
      };
    }
    return {
      success: true,
      data: res.data?.data || res.data
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const getCandidateInterviewRecording = async (
  levelAttemptId: string
): Promise<ActionResponse> => {
  try {
    const res = await authGet(
      `/candidates/interview/attempt/${levelAttemptId}/recording`
    );
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch interview recording'
      };
    }
    return {
      success: true,
      data: res.data?.data || res.data
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

