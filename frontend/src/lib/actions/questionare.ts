'use server';

import { authPost, authGet, authPut, authDelete } from "../api";
import { revalidatePath } from 'next/cache';
import { handleFormResponse, handlePaginatedResponse, ApiResponse } from '../response-handler';

// ==================== QUESTIONNAIRE MANAGEMENT ====================

/**
 * Create a single reusable questionnaire at organization level
 */
export const createQuestionnaire = async (questionData: {
  question: string;
  questionType: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'BOOLEAN' | 'TEXT' | 'NUMBER' | 'DATE';
  options?: string[];
  expectedAnswer?: string;
  weightage?: number;
  category?: string;
}) => {
  const res = await authPost('/questionnaires', questionData);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaire created successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Questionnaire created successfully!',
    errorToastMessage: 'Failed to create questionnaire'
  });

  if (result.success) {
    revalidatePath('/dashboard/questionnaires');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to create questionnaire' };
  }
};

/**
 * Create multiple reusable questionnaires in bulk
 */
export const bulkCreateQuestionnaires = async (data: {
  questions: Array<{
    question: string;
    questionType: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'BOOLEAN' | 'TEXT' | 'NUMBER' | 'DATE';
    options?: string[];
    expectedAnswer?: string;
    weightage?: number;
    category?: string;
  }>;
}) => {
  const res = await authPost('/questionnaires/bulk', data);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaires created successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Questionnaires created successfully!',
    errorToastMessage: 'Failed to create questionnaires'
  });

  if (result.success) {
    revalidatePath('/dashboard/questionnaires');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to create questionnaires' };
  }
};

/**
 * Get all questionnaires (with optional job filter)
 * @param filters.jobId - If provided, returns only questions linked to that job
 * @param filters.category - Filter by category
 * @param filters.isActive - Filter by active status
 */
export const getQuestionnaires = async (filters?: {
  jobId?: number;
  isActive?: boolean;
  category?: string;
  page?: number;
  pageSize?: number;
  search?: string;
  questionType?: string;
  showOnlyLinked?: boolean;
  sortBy?: string;
  sortOrder?: string;
}) => {
  const params = new URLSearchParams();
  if (filters?.jobId !== undefined) {
    params.append('jobId', String(filters.jobId));
  }
  if (filters?.isActive !== undefined) {
    params.append('isActive', String(filters.isActive));
  }
  if (filters?.category) {
    params.append('category', filters.category);
  }
  if (filters?.page !== undefined) {
    params.append('page', String(filters.page));
  }
  if (filters?.pageSize !== undefined) {
    params.append('pageSize', String(filters.pageSize));
  }
  if (filters?.search) {
    params.append('search', filters.search);
  }
  if (filters?.questionType) {
    params.append('questionType', filters.questionType);
  }
  if (filters?.showOnlyLinked !== undefined) {
    params.append('showOnlyLinked', String(filters.showOnlyLinked));
  }
  if (filters?.sortBy) {
    params.append('sortBy', filters.sortBy);
  }
  if (filters?.sortOrder) {
    params.append('sortOrder', filters.sortOrder);
  }
  
  const queryString = params.toString();
  const res = await authGet(`/questionnaires${queryString ? `?${queryString}` : ''}`);
  
  const result = handlePaginatedResponse({
    success: !res.error,
    data: res.error ? [] : res.data?.data || res.data || [],
    pagination: res.error ? { total: 0, page: 1, pageSize: 10, totalPages: 0 } : res.data?.pagination,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaires fetched successfully'
  } as ApiResponse<any[]>, {
    showErrorToast: true,
    errorToastMessage: 'Failed to fetch questionnaires'
  });

  if (result) {
    return {
      success: true,
      data: result.data,
      pagination: result.pagination
    };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to fetch questionnaires',
      data: [],
      pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 }
    };
  }
};

/**
 * Get a single questionnaire by ID
 */
export const getQuestionnaire = async (questionnaireId: number) => {
  const res = await authGet(`/questionnaires/${questionnaireId}`);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaire fetched successfully'
  } as ApiResponse, {
    showErrorToast: true,
    errorToastMessage: 'Failed to fetch questionnaire'
  });

  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to fetch questionnaire' };
  }
};

/**
 * Update a questionnaire
 */
export const updateQuestionnaire = async (
  questionnaireId: number,
  questionData: Partial<{
    question: string;
    questionType: string;
    options: string[];
    expectedAnswer: string;
    weightage: number;
    category: string;
    isActive: boolean;
  }>
) => {
  const res = await authPut(`/questionnaires/${questionnaireId}`, questionData);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaire updated successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Questionnaire updated successfully!',
    errorToastMessage: 'Failed to update questionnaire'
  });

  if (result.success) {
    revalidatePath('/dashboard/questionnaires');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to update questionnaire' };
  }
};

/**
 * Delete a questionnaire (soft delete)
 */
export const deleteQuestionnaire = async (questionnaireId: number) => {
  const res = await authDelete(`/questionnaires/${questionnaireId}`);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaire deleted successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Questionnaire deleted successfully!',
    errorToastMessage: 'Failed to delete questionnaire'
  });

  if (result.success) {
    revalidatePath('/dashboard/questionnaires');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to delete questionnaire' };
  }
};

// ==================== JOB-QUESTIONNAIRE LINKING ====================

/**
 * Link questionnaires to a job
 */
export const linkQuestionnairesToJob = async (
  jobId: number,
  data: {
    questionnaireIds: number[];
    isRequired?: boolean;
    order?: number;
  }
) => {
  const res = await authPost(`/jobs/${jobId}/questionnaires/link`, data);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaires linked successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Questionnaires linked successfully!',
    errorToastMessage: 'Failed to link questionnaires'
  });

  if (result.success) {
    revalidatePath(`/dashboard/jobs/${jobId}/draft`);
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to link questionnaires' };
  }
};

/**
 * Unlink a questionnaire from a job (soft delete)
 */
export const unlinkQuestionnaireFromJob = async (
  jobId: number,
  questionnaireId: number
) => {
  const res = await authDelete(`/jobs/${jobId}/questionnaires/${questionnaireId}/unlink`);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaire unlinked successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Questionnaire unlinked successfully!',
    errorToastMessage: 'Failed to unlink questionnaire'
  });

  if (result.success) {
    revalidatePath(`/dashboard/jobs/${jobId}/draft`);
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to unlink questionnaire' };
  }
};

/**
 * Update job-questionnaire link settings
 */
export const updateJobQuestionnaireSettings = async (
  jobId: number,
  questionnaireId: number,
  settings: {
    isRequired?: boolean;
    order?: number;
    isActive?: boolean;
  }
) => {
  const res = await authPut(`/jobs/${jobId}/questionnaires/${questionnaireId}/settings`, settings);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Questionnaire settings updated successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Questionnaire settings updated successfully!',
    errorToastMessage: 'Failed to update questionnaire settings'
  });

  if (result.success) {
    revalidatePath(`/dashboard/jobs/${jobId}/draft`);
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to update questionnaire settings' };
  }
};

/**
 * Get questionnaires for a specific job
 * (Convenience wrapper around getQuestionnaires with jobId filter)
 */
export const getJobQuestionnaires = async (jobId: number, filters?: {
  isActive?: boolean;
  category?: string;
}) => {
  return getQuestionnaires({ jobId, ...filters });
};

/**
 * Get questionnaire analytics for a job
 */
export const getJobQuestionnaireAnalytics = async (jobId: number) => {
  const res = await authGet(`/jobs/${jobId}/questionnaires/analytics`);
  if (res.error) {
    throw new Error(`Failed to fetch questionnaire analytics: ${res.message}`);
  }
  return res.data;
};

// ==================== CANDIDATE RESPONSES ====================

/**
 * Submit candidate response to a questionnaire
 */
export const submitCandidateResponse = async (
  jobId: number,
  candidateId: number,
  responseData: {
    questionnaireId: number;
    answer: string;
    answerMetadata?: any;
  }
) => {
  const res = await authPost(`/jobs/${jobId}/candidates/${candidateId}/responses`, responseData);
  if (res.error) {
    throw new Error(`Failed to submit response: ${res.message}`);
  }
  return res.data;
};

/**
 * Get candidate responses for a job
 */
export const getCandidateResponses = async (jobId: number, candidateId: number) => {
  const res = await authGet(`/jobs/${jobId}/candidates/${candidateId}/responses`);
  if (res.error) {
    throw new Error(`Failed to fetch candidate responses: ${res.message}`);
  }
  return res.data;
};

/**
 * Filter candidates by questionnaire responses
 */
export const filterCandidatesByResponses = async (jobId: number, filters?: {
  minScore?: number;
  correctOnly?: boolean;
  questionnaireId?: number;
  category?: string;
}) => {
  const params = new URLSearchParams();
  if (filters?.minScore !== undefined) {
    params.append('minScore', String(filters.minScore));
  }
  if (filters?.correctOnly !== undefined) {
    params.append('correctOnly', String(filters.correctOnly));
  }
  if (filters?.questionnaireId !== undefined) {
    params.append('questionnaireId', String(filters.questionnaireId));
  }
  if (filters?.category) {
    params.append('category', filters.category);
  }
  
  const queryString = params.toString();
  const res = await authGet(`/jobs/${jobId}/candidates/filter${queryString ? `?${queryString}` : ''}`);
  if (res.error) {
    throw new Error(`Failed to filter candidates: ${res.message}`);
  }
  return res.data;
};