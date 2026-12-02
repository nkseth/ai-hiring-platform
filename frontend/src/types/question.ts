export interface QuestionFormData {
  question_name: string;
  question_description: string;
  difficulty: string;
  score: string;
  question_type: number;
  category: number[];
  sub_category: number[];
  mcq?: {
    mcq_type: 'NORMAL' | 'COMPREHENSION';
    options?: Array<{
      id: string;
      option_name: string;
      selected: boolean;
      image_file: null;
    }>;
    comprehension_data?: {
      question_sets: Array<{
        question_name: string;
        question_description: string;
        difficulty: string;
        score: string;
        options: Array<{
          id: string;
          option_name: string;
          selected: boolean;
          image_file: null;
        }>;
      }>;
    };
  };
  assignment?: {
    recommended_time: string;
    skills: string;
  };
  coding?: {
    sample_test_cases: Array<{
      input: string;
      output: string;
      explanation: string;
    }>;
    constraints: string;
    input_description: string;
    output_description: string;
    tags: string;
    test_cases: Array<{
      input: string;
      output: string;
    }>;
    stubs: any[];
  };
}

export interface FormErrors {
  [key: string]: string | undefined;
}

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

export const MCQ_TYPES = [
  { id: 'NORMAL', name: 'Normal' },
  { id: 'COMPREHENSION', name: 'Comprehensive' }
];
