export interface Question {
  id: number;
  question_id: number;
  question_name: string;
  question_description: string;
  score: number;
  level: number;
  question_type: number;
  category: string;
  sub_category?: string;
  difficulty: string;
  number_of_uses: number;
  last_used: string;
  is_public: boolean;
  stimulus?: string;
  is_in_assessment: boolean;
  extra_data?: {
    options?: Array<{
      description: string;
      is_correct: boolean;
    }>;
  };
  created_by: number;
  use_count: number;
  latest_assessment_id?: number;
  is_ai_generated: boolean;
  latest_assessment_date?: string;
}

export interface AssessmentData {
  assessment_id: number;
  assessment_name: string;
  assessment_min_percentage: number;
  assessment_duration: string;
  assessment_start_time: string;
  assessment_end_time: string;
  is_active: boolean;
  created_by: number;
  assessment_status: number;
  allowed_lang: number[];
  is_proctored: boolean;
  assessment_type: number;
  show_result: boolean;
  shuffle_options: boolean;
  mail_block?: string;
  parent?: string;
  instructions?: string;
  is_flexi_end: boolean;
  sections: any[];
  hex_token: string;
  total_candidates: number;
  auto_select_question: boolean;
  assessment_url: string;
  question_count: number;
}

// Constants
export const PROGRAMMING_LANGUAGES = [
  { id: 1, name: 'Python' },
  { id: 2, name: 'Java' },
  { id: 3, name: 'C++' },
  { id: 4, name: 'C' },
  { id: 5, name: 'Php' },
  { id: 6, name: 'Node Js' },
  { id: 7, name: 'Perl' },
  { id: 8, name: 'Ruby' },
  { id: 9, name: 'R' },
  { id: 10, name: 'Lua' },
  { id: 11, name: 'Javascript' },
  { id: 12, name: 'C#' }
];

export const ASSESSMENT_STATUS = [
  { id: 1, name: 'Expired' },
  { id: 2, name: 'Active' },
  { id: 3, name: 'Started' },
  { id: 8, name: 'Draft' }
];

export const ASSESSMENT_TYPE = [
  { id: 1, name: 'Coding' },
  { id: 2, name: 'Mcq' },
  { id: 4, name: 'Assignment' }
];

export const DIFFICULTY_LEVEL = [
  { id: 1, name: 'Easy' },
  { id: 2, name: 'Medium' },
  { id: 3, name: 'Hard' }
];

export const QUESTION_TYPE = [
  { id: 1, name: 'Coding' },
  { id: 2, name: 'Mcq' },
  { id: 4, name: 'Assignment' }
];

export const CATEGORIES = [
  { id: 4, name: 'Programming' },
  { id: 69, name: 'Data Structures' },
  { id: 70, name: 'Algorithms' },
  { id: 71, name: 'Web Development' }
];

export const SUB_CATEGORIES = [
  { id: 1, name: 'Arrays' },
  { id: 2, name: 'Strings' },
  { id: 3, name: 'Trees' },
  { id: 4, name: 'Graphs' }
];

export interface FavoriteQuestionList {
  id: number;
  question_list_name: string;
  question_list_description: string;
  question_list: number[];
}
