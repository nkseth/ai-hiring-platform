export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'BOOLEAN' | 'TEXT' | 'NUMBER' | 'DATE';

// Master Questionnaire (organization-level reusable question)
export interface Questionnaire {
  id: number;
  organizationId?: number;
  question: string;
  questionType: QuestionType;
  options?: string[];
  expectedAnswer?: string;
  weightage?: number;
  category?: string;
  isActive: boolean;
  createdBy?: number;
  createdAt: string | Date;
  updatedAt: string | Date;
  // Metadata from relations
  jobLinks?: JobQuestionnaireLink[];
  isInJob?: boolean; // Indicates if questionnaire is linked to a specific job
  _count?: {
    jobLinks?: number;
    responses?: number;
  };
}

// Junction table for linking questionnaires to jobs
export interface JobQuestionnaireLink {
  id: number;
  jobId: number;
  questionnaireId: number;
  isRequired: boolean;
  order: number;
  isActive: boolean;
  linkedAt: string | Date;
  linkedBy?: number;
  updatedAt: string | Date;
  // Relations
  questionnaire?: Questionnaire;
  job?: {
    id: number;
    title: string;
  };
}

// Legacy type for backwards compatibility (represents a linked questionnaire)
export interface JobQuestionnaire extends Questionnaire {
  jobId: number;
  isRequired: boolean;
  order?: number;
}

// Candidate response to a questionnaire
export interface QuestionnaireResponse {
  id: number;
  questionnaireId: number;
  candidateId: number;
  jobId: number;
  answer: string;
  answerMetadata?: any;
  score?: number;
  isCorrect?: boolean;
  respondedAt: string | Date;
  // Relations
  questionnaire?: Questionnaire;
}

export interface QuestionnaireAnalytics {
  questions: Array<{
    questionnaireId: number;
    question: string;
    questionType: QuestionType;
    category?: string;
    isRequired: boolean;
    order: number;
    totalResponses: number;
    averageScore?: number;
    correctPercentage?: number;
    weightage?: number;
  }>;
  summary: {
    totalQuestions: number;
    totalResponses: number;
  };
}

export interface CandidateResponseSummary {
  responses: QuestionnaireResponse[];
  summary: {
    totalQuestions: number;
    averageScore?: number;
    correctAnswers?: number;
  };
}

// Payload types
export interface CreateQuestionnairePayload {
  question: string;
  questionType: QuestionType;
  options?: string[];
  expectedAnswer?: string;
  weightage?: number;
  category?: string;
}

export interface BulkCreateQuestionnairesPayload {
  questions: CreateQuestionnairePayload[];
}

export interface LinkQuestionnairesToJobPayload {
  questionnaireIds: number[];
  isRequired?: boolean;
  order?: number;
}

export interface UpdateQuestionnairePayload extends Partial<CreateQuestionnairePayload> {
  isActive?: boolean;
}

export interface UpdateJobQuestionnaireSettingsPayload {
  isRequired?: boolean;
  order?: number;
  isActive?: boolean;
}

export interface SubmitCandidateResponsePayload {
  questionnaireId: number;
  answer: string;
  answerMetadata?: any;
}

export interface FilterCandidatesPayload {
  minScore?: number;
  correctOnly?: boolean;
  questionnaireId?: number;
  category?: string;
}
