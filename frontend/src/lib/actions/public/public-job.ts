const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

import {
  uploadResumeWithPresignedUrl,
  type ResumeUploadLifecycleStatus,
  type ResumeUploadProgress,
  type ResumeUploadActionResponse,
  type ResumeUploadConfirmPayload,
  type ResumeUploadMetadata,
  type ResumeUploadPresignData
} from '@/lib/resume-upload';

// Response type for consistent return values
type ActionResponse<T = any> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
};

type QuestionnaireResponse = {
  questionnaireId: number;
  answer: any;
};

const getErrorMessage = async (response: Response, fallback: string) => {
  const errorData = await response.json().catch(() => ({}));
  return errorData.message || response.statusText || fallback;
};

const buildOrganizationQuery = (organizationId: string | number) =>
  new URLSearchParams({ organizationId: String(organizationId) }).toString();

const presignPublicResumeUpload = async (
  jobId: number | string,
  organizationId: string | number,
  payload: ResumeUploadMetadata
): Promise<ResumeUploadActionResponse<ResumeUploadPresignData>> => {
  try {
    const query = buildOrganizationQuery(organizationId);
    const res = await fetch(
      `${API_BASE_URL}/public/jobs/${jobId}/candidates/resume/presign?${query}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      }
    );

    if (!res.ok) {
      return {
        success: false,
        error: await getErrorMessage(res, 'Failed to prepare resume upload')
      };
    }

    const data = await res.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to prepare resume upload'
    };
  }
};

const confirmPublicResumeUpload = async (
  jobId: number | string,
  organizationId: string | number,
  payload: ResumeUploadConfirmPayload<{
    questionnaireResponses?: QuestionnaireResponse[];
  }>
): Promise<ActionResponse> => {
  try {
    const query = buildOrganizationQuery(organizationId);
    const res = await fetch(
      `${API_BASE_URL}/public/jobs/${jobId}/candidates/resume/confirm?${query}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      }
    );

    if (!res.ok) {
      return {
        success: false,
        error: await getErrorMessage(res, 'Failed to confirm resume upload')
      };
    }

    const data = await res.json();
    return {
      success: true,
      data,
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

// Get public job listing (paginated, with search/filters)
// NOTE: the backend's GET /public/jobs list endpoint is intentionally disabled
// (see routers/public/routes.js in hireflow-backend) - this returns an empty
// result instead of calling it, so the public job listing page shows a normal
// empty state rather than erroring, until that endpoint is turned back on.
export const getPublicJobs = async (_params: {
  page?: number;
  pageSize?: number;
  search?: string;
  location?: string;
  jobType?: string;
  jobCategory?: string;
} = {}): Promise<ActionResponse<{ jobs: any[]; total: number }>> => {
  return { success: true, data: { jobs: [], total: 0 } };
};

// Get single public job details
export const getPublicJob = async (jobId: number | string, params: Record<string, any> = {}): Promise<ActionResponse> => {
  try {
    const query = new URLSearchParams(Object.entries(params || {})).toString();
    const res = await fetch(`${API_BASE_URL}/public/jobs/${jobId}${query ? `?${query}` : ''}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.message || res.statusText || 'Failed to fetch job' };
    }
    const data = await res.json();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'An unexpected error occurred' };
  }
};

// Get job questionnaires
export const getJobQuestionnaires = async (jobId: number | string, organizationId: string | number): Promise<ActionResponse> => {
  try {
    if (!organizationId) {
      return { success: false, error: 'organizationId is required as query parameter' };
    }

    const query = new URLSearchParams({ organizationId: String(organizationId) }).toString();
    const res = await fetch(`${API_BASE_URL}/public/jobs/${jobId}/questionnaires?${query}`);
    
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.message || res.statusText || 'Failed to fetch questionnaires' };
    }
    
    const data = await res.json();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'An unexpected error occurred' };
  }
};

// Public apply to job with resume using FormData. organizationId must be sent as query param.
// Optionally accepts questionnaire responses in the formData as a JSON string.
export const applyToJobWithResume = async (
  jobId: number | string, 
  file: File, 
  organizationId?: string | number,
  questionnaireResponses?: QuestionnaireResponse[],
  options?: {
    onStatusChange?: (status: ResumeUploadLifecycleStatus) => void;
    onUploadProgress?: (progress: ResumeUploadProgress) => void;
  }
): Promise<ActionResponse> => {
  if (!organizationId) {
    return { success: false, error: 'organizationId is required as query parameter' };
  }

  return uploadResumeWithPresignedUrl({
    file,
    createPresign: (payload) =>
      presignPublicResumeUpload(jobId, organizationId, payload),
    confirmUpload: (payload) =>
      confirmPublicResumeUpload(jobId, organizationId, {
        ...payload,
        questionnaireResponses
      }),
    onStatusChange: options?.onStatusChange,
    onUploadProgress: options?.onUploadProgress
  });
};
