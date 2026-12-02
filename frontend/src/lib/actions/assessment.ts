'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';
import { parseTimestampRangeToParams } from '../format';


// Assessments API
interface AssessmentFilters {
  page?: number;
  pageSize?: number;
  cursor?: number;
  search?: string;
  assessment_type?: number;
  assessment_status?: number;
  is_active?: boolean;
  is_proctored?: boolean;
  show_result?: boolean;
  assessment_start_time?: string;
  assessment_start_time_from?: string;
  assessment_start_time_to?: string;
  assessment_end_time_from?: string;
  assessment_end_time_to?: string;
  ordering?: string;
  // Legacy filters for backward compatibility
  status?: string;
  sortBy?: string;
  sortOrder?: string;
}

// Helper function to build ordering string from legacy sortBy/sortOrder
const buildOrderingString = (
  sortBy?: string,
  sortOrder?: string
): string | undefined => {
  if (!sortBy) return undefined;

  // Use the field names directly since they match the schema
  const prefix = sortOrder === 'desc' ? '-' : '';
  return `${prefix}${sortBy}`;
};

// Updated getAssessments function
export const getAssessments = async (filters: AssessmentFilters) => {
  const {
    page = 1,
    pageSize = 10,
    cursor,
    search,
    assessment_type,
    assessment_status,
    is_active,
    is_proctored,
    show_result,
    assessment_start_time,
    assessment_start_time_from,
    assessment_start_time_to,
    ordering,
    // Legacy params
    status,
    sortBy,
    sortOrder
  } = filters;

  // Validate pagination parameters
  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  // Build URL parameters with correct parameter names matching backend
  const params = new URLSearchParams({
    page: validPage.toString(), // Changed from page_no to match your backend
    pageSize: validPageSize.toString() // Changed from page_size to match your backend
  });

  // Add optional cursor parameter
  if (cursor !== undefined) {
    params.append('cursor', cursor.toString());
  }

  // Add search filter
  if (search && search.trim()) {
    params.append('search', search.trim());
  }

  // Add assessment type filter
  if (assessment_type !== undefined) {
    params.append('assessment_type', assessment_type.toString());
  }

  // Add assessment status filter
  if (assessment_status !== undefined) {
    params.append('assessment_status', assessment_status.toString());
  }

  // Add active status filter
  if (is_active !== undefined) {
    params.append('is_active', is_active.toString());
  }

  // Add proctored filter
  if (is_proctored !== undefined) {
    params.append('is_proctored', is_proctored.toString());
  }

  // Add show result filter
  if (show_result !== undefined) {
    params.append('show_result', show_result.toString());
  }

  // Handle assessment_start_time date range (from date picker)
  if (!assessment_start_time_from && !assessment_start_time_to && assessment_start_time?.includes(',')) {
    const rangeParams = parseTimestampRangeToParams(
      assessment_start_time,
      'assessment_start_time_from',
      'assessment_start_time_to'
    );
    for (const [key, value] of Object.entries(rangeParams)) {
      params.append(key, value);
    }
  }



  // Add ordering - prioritize new ordering param over legacy sortBy/sortOrder
  const finalOrdering = ordering || buildOrderingString(sortBy, sortOrder);
  if (finalOrdering) {
    params.append('ordering', finalOrdering);
  }

  // Legacy status filter (if you still need it)
  if (status) {
    params.append('status', status);
  }

  const res = await authGet(`/candidates/assessments?${params.toString()}`);
  if (res.error) {
    return null;
  }
  return res.data;
};

export const getAssessmentDetails = async (assessmentId: number) => {
  const res = await authGet(`/candidates/assessments/${assessmentId}/details`);

  return res.data;
};

export const getAssessmentCandidates = async (
  filters: any = {},
  assessmentId: number
) => {
  const { cursor, pageSize = 10 } = filters;
  // Validate pageSize
  const validPageSize = Math.min(100, Math.max(1, pageSize));
  // Build URL parameters
  const params = new URLSearchParams({
    pageSize: validPageSize.toString()
  });
  if (cursor !== undefined) {
    params.append('cursor', cursor.toString());
  }
  const res = await authGet(
    `/candidates/assessments/candidates/${assessmentId}?${params.toString()}`
  );

  return res.data;
};

export const getAssessmentQuestions = async (filters: any = {}) => {
  const {
    page = 1,
    pageSize = 10,
    assessment_id,
    question_type,
    search,
    level,
    is_public,
    use_count
  } = filters;

  // Add query parameters to the request
  const queryParams = new URLSearchParams({
    page_no: page.toString(),
    page_size: pageSize.toString()
  });

  if (assessment_id) {
    queryParams.append('assessment_id', assessment_id.toString());
  }

  if (question_type) {
    queryParams.append('question_type', question_type.toString());
  }

  if (level !== undefined && level !== null && level !== '') {
    queryParams.append('level', level.toString());
  }

  // Add is_public filter
  if (is_public !== undefined && is_public !== null && is_public !== '') {
    queryParams.append('is_public', is_public.toString());
  }

  // Add use_count filter
  if (use_count !== undefined && use_count !== null && use_count !== '') {
    queryParams.append('use_count', use_count.toString());
  }

  // Add optional filters
  if (search) queryParams.append('search', search);

  const res = await authGet(`/assessments/questions?${queryParams.toString()}`);
  if (res.error) {
    return {
      success: false,
      message: `Failed to fetch questions: ${res.message}`,
      questions: [],
      current_page: 1,
      total_pages: 1,
      total_count: 0
    };
  }
  return {
    success: true,
    ...res.data
  };
};

export const getCandidateDetails = async (
  assessmentId: number,
  candidateId: number
) => {
  const res = await authGet(
    `/assessments/${assessmentId}/candidates/${candidateId}/details`
  );

  return res.data;
};

export const createAssessment = async (assessmentData: any) => {
  const res = await authPost('/candidates/assessments', assessmentData);
  if (res.error) {
    throw new Error(`Failed to create assessment: ${res.message}`);
  }
  revalidatePath('/dashboard/assessments');
  return res.data;
};

export const updateAssessment = async (assessmentData: any) => {
  const res = await authPut(
    `/candidates/assessments/${assessmentData.assessment_id}`,
    assessmentData
  );

  revalidatePath('/dashboard/assessments');
  revalidatePath(`/dashboard/assessments/${assessmentData.assessment_id}`);
  return res.data;
};

export const cloneAssessment = async (assessmentId: number) => {
  const res = await authPost(
    `/candidates/assessments/clone-assessment/${assessmentId}`,
    undefined
  );

  revalidatePath('/dashboard/assessments');
  return res.data;
};

export const deleteAssessment = async (assessmentId: number) => {
  const res = await authDelete(`/candidates/assessments/${assessmentId}`);

  revalidatePath('/dashboard/assessments');
  return res.data;
};

export const addQuestionsToAssessment = async (data: any) => {
  const res = await authPost('/candidates/assessments/add-questions', data);
  return res.data;
};

export const addRandomQuestionsToAssessment = async (data: any) => {
  const res = await authPost(
    `/candidates/assessments/${data.assessment_id}/questions/random`,
    data
  );

  revalidatePath('/dashboard/assessments');
  revalidatePath(`/dashboard/assessments/${data.assessment_id}`);
  return res.data;
};

export const removeQuestionsFromAssessment = async (data: any) => {
  const res = await authDelete(
    '/candidates/assessments/remove-questions',
    data
  );

  revalidatePath('/dashboard/assessments');
  revalidatePath(`/dashboard/assessments/${data.assessment_id}`);
  return res.data;
};

// Add a question to a favorite list
export const addQuestionToFavoriteList = async (data: {
  question_list_id: number;
  assessment_id: number;
}) => {
  const res = await authPost(
    '/candidates/assessments/favorite-question/add',
    data
  );
  if (res.error) {
    return {
      success: false,
      error: res.message || 'Failed to add question to favorite list'
    };
  }
  return { success: true, data: res.data };
};

// Remove a question from a favorite list
export const removeQuestionFromFavoriteList = async (data: {
  question_list_id: number;
  assessment_id: number;
}) => {
  const res = await authPost(
    '/candidates/assessments/favorite-question/remove',
    data
  );
  if (res.error) {
    return {
      success: false,
      error: res.message || 'Failed to remove question from favorite list'
    };
  }
  return { success: true, data: res.data };
};
