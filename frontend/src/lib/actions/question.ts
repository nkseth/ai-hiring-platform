'use server';
import { authGet, authPost, authPut, authDelete } from '../api';

interface QuestionFilters {
  page?: number;
  page_no?: number;
  pageSize?: number;
  page_size?: number;
  question_type?: number;
  assessment_id?: number;
  is_public?: boolean;
  level?: number | number[];
  category?: string;
  use_count?: number | number[];
  cursor?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  difficulty?: string;
  type?: string;
}

interface RandomQuestionFilters {
  duration?: string;
  count?: number;
  difficulty?: string;
}

interface MCQCategoryFilters {
  question_type?: number;
}

interface DownloadFilters {
  format?: string;
  filters?: any;
}

// Get all questions with comprehensive filtering
export const getAllQuestions = async (filters: any = {}) => {
  const {
    page = 1,
    pageSize = 10,
    assessment_id,
    question_type = 2,
    search,
    level, // Changed from difficulty
    is_public, // Changed from visibility
    use_count,
    category
  } = filters;

  // Add query parameters to the request
  const queryParams = new URLSearchParams({
    page_no: page.toString(), // Backend uses page_no
    page_size: pageSize.toString() // Backend uses page_size
  });

  if (assessment_id) {
    queryParams.append('assessment_id', assessment_id.toString());
  }

  if (question_type) {
    queryParams.append('question_type', question_type.toString());
  }

  if (category) {
    queryParams.append('category', category.toString());
  }

  // Handle level as array parameter (backend expects level[] for arrays)
  if (level !== undefined && level !== null && level !== '') {
    queryParams.append('level', level.toString());
  }

  // Handle is_public filter
  if (is_public !== undefined && is_public !== null && is_public !== '') {
    queryParams.append('is_public', is_public.toString());
  }

  // Handle use_count as array parameter (backend expects use_count[] for arrays)
  if (use_count !== undefined && use_count !== null && use_count !== '') {
    const uses = Array.isArray(use_count) ? use_count : [use_count];
    uses.forEach((u) => queryParams.append('use_count[]', u.toString()));
  }

  // Add search filter
  if (search) queryParams.append('search', search);

  const res = await authGet(`/assessments/questions?${queryParams.toString()}`);
  if (res.error) {
    return {
      success: false,
      message: `Failed to fetch questions: ${res.message}`,
      questions: [],
      pagination: {
        total: 0,
        page: 1,
        pageSize: pageSize,
        totalPages: 1,
        next_cursor: null,
        previous_cursor: null
      }
    };
  }
  return {
    success: true,
    ...res.data
  };
};

// Create a new question
export const createQuestion = async (questionData: any) => {
  const res = await authPost('/assessments/questions', questionData);
  if (res.error) {
    throw new Error(`Failed to create question: ${res.message}`);
  }
  return res.data;
};

// Get random questions by type
export const getRandomQuestions = async (
  questionType: string,
  filters: RandomQuestionFilters = {}
) => {
  const { duration = '1:00', count, difficulty } = filters;
  const params = new URLSearchParams();
  params.append('duration', duration);
  if (count !== undefined) {
    params.append('count', count.toString());
  }
  if (difficulty) {
    params.append('difficulty', difficulty);
  }
  const res = await authGet(
    `/assessments/questions/${questionType}/random?${params.toString()}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch random questions: ${res.message}`);
  }
  return res.data;
};

// Get MCQ categories
export const getMCQCategories = async (filters: MCQCategoryFilters = {}) => {
  const { question_type = 2 } = filters;
  const params = new URLSearchParams();
  params.append('question_type', question_type.toString());
  const res = await authGet(
    `/assessments/questions/mcq-categories?${params.toString()}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch MCQ categories: ${res.message}`);
  }
  return res.data;
};

// Download questions by type
export const downloadQuestions = async (
  questionType: string,
  filters: DownloadFilters = {}
) => {
  const { format = 'csv', filters: additionalFilters } = filters;
  const params = new URLSearchParams();
  params.append('format', format);
  if (additionalFilters) {
    params.append('filters', JSON.stringify(additionalFilters));
  }
  const res = await authGet(
    `/assessments/questions/download/${questionType}?${params.toString()}`
  );
  if (res.error) {
    throw new Error(`Failed to download questions: ${res.message}`);
  }
  return res.data;
};

// Mark question as answered for a candidate
export const markQuestionAnswered = async (
  questionId: string | number,
  candidateId: string | number,
  answerData: any
) => {
  const res = await authPost(
    `/assessments/questions/${questionId}/candidates/${candidateId}/answered`,
    answerData
  );
  if (res.error) {
    throw new Error(`Failed to mark question as answered: ${res.message}`);
  }
  return res.data;
};

// Get question details by ID
export const getQuestionById = async (questionId: string | number) => {
  const res = await authGet(`/assessments/questions/${questionId}`);
  if (res.error) {
    throw new Error(`Failed to fetch question details: ${res.message}`);
  }
  return res.data;
};

// Update question by ID
export const updateQuestion = async (
  questionId: string | number,
  questionData: any
) => {
  const res = await authPut(
    `/assessments/questions/${questionId}`,
    questionData
  );
  if (res.error) {
    throw new Error(`Failed to update question: ${res.message}`);
  }
  return res.data;
};

// Delete question by ID
export const deleteQuestion = async (questionId: string | number) => {
  const res = await authDelete(`/assessments/questions/${questionId}`);
  if (res.error) {
    throw new Error(`Failed to delete question: ${res.message}`);
  }
  return res.data;
};

// List favorite question lists
export const getFavoriteQuestionLists = async () => {
  const res = await authGet('/assessments/questions/favorite-question-lists');
  if (res.error) {
    return {
      success: false,
      error: res.message || 'Failed to fetch favorite question lists'
    };
  }
  // Handle both array and wrapped responses (mapping fix)
  const raw = res.data;
  const data = Array.isArray(raw) ? raw : (raw?.data || raw?.results || []);
  return { success: true, data };
};

// Create a favorite question list
export const createFavoriteQuestionList = async (data: {
  question_list_name: string;
  question_list_description: string;
  question_list: number[];
}) => {
  const res = await authPost(
    '/assessments/questions/favorite-question-lists/create',
    data
  );
  if (res.error) {
    return {
      success: false,
      error: res.message || 'Failed to create favorite question list'
    };
  }
  return { success: true, data: res.data };
};
