// Get Questions Schema
const getQuestionsSchema = {
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", minimum: 1, default: 1 },
      page_no: { type: "integer", minimum: 1, default: 1 },
      pageSize: { type: "integer", minimum: 1, maximum: 100, default: 10 },
      page_size: { type: "integer", minimum: 1, maximum: 100, default: 10 },
      question_type: { type: "integer", default: 1 },
      assessment_id: { type: "integer" },
      is_public: { type: "boolean" },
      level: {
        oneOf: [
          { type: "integer" },
          { type: "array", items: { type: "integer" } },
        ],
      },
      category: { type: "integer" },
      use_count: {
        oneOf: [
          { type: "integer" },
          { type: "array", items: { type: "integer" } },
        ],
      },
      search: { type: "string" },
      sortBy: { type: "string" },
      sortOrder: { type: "string", enum: ["asc", "desc"], default: "asc" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        questions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question_id: { type: "integer" },
              question_name: { type: "string" },
              question_description: { type: "string" },
              score: { type: "integer" },
              level: { type: "integer" },
              question_type: { type: "integer" },
              category: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    category_id: { type: "integer" },
                    category_name: { type: "string" },
                  },
                },
              },
              sub_category: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    sub_category_id: { type: "integer" },
                    sub_category_name: { type: "string" },
                    question_category: {
                      type: "array",
                      items: { type: "integer" },
                    },
                  },
                },
              },
              is_public: { type: "boolean" },
              stimulus: { type: ["string", "null"] },
              is_in_assessment: { type: "boolean" },
              extra_data: {
                type: "object",
                properties: {
                  options: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        description: { type: "string" },
                        is_correct: { type: "boolean" },
                      },
                      required: ["description", "is_correct"],
                    },
                  },
                  // For coding questions (when question_type = 1)
                  input_description: { type: "string" },
                  output_description: { type: "string" },
                  constraints: { type: "string" },
                  sample_input: { type: "string" },
                  sample_output: { type: "string" },
                  explanation: { type: ["string", "null"] },
                },
              },
              created_by: { type: "integer" },
              use_count: { type: "integer" },
              latest_assessment_id: { type: ["integer", "null"] },
              is_ai_generated: { type: "boolean" },
              latest_assessment_date: {
                type: ["string", "null"],
                format: "date-time",
              },
            },
            required: [
              "question_id",
              "question_name",
              "question_description",
              "score",
              "level",
              "question_type",
              "category",
              "sub_category",
              "is_public",
              "is_in_assessment",
              "created_by",
              "use_count",
              "is_ai_generated",
            ],
          },
        },
        pagination: {
          type: "object",
          properties: {
            total: { type: "integer" },
            page: { type: "integer" },
            pageSize: { type: "integer" },
            totalPages: { type: "integer" },
          },
          required: ["total", "page", "pageSize", "totalPages"],
        },
      },
      required: ["questions", "pagination"],
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
      required: ["error"],
    },
  },
  description: "Get all questions with filtering and sorting",
  tags: ["questions"],
  summary: "Get All Questions",
  security: [{ bearerAuth: [] }],
};

// Create Question Schema (General)
const createQuestionSchema = {
  body: {
    type: "object",
    properties: {
      question_name: { type: "string" },
      question_description: { type: "string" },
      difficulty: { type: "string" },
      score: { type: "string" },
      question_type: { type: "integer" },
      category: { type: "array", items: { type: "integer" } },
      sub_category: { type: "array", items: { type: "integer" } },
      mcq: {
        type: "object",
        properties: {
          mcq_type: { type: "string" },
          options: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                option_name: { type: "string" },
                selected: { type: "boolean" },
                image_file: { type: ["string", "null"] },
              },
            },
          },
        },
      },
    },
    required: [
      "question_name",
      "question_description",
      "difficulty",
      "score",
      "question_type",
    ],
  },
  response: {
    201: {
      type: "object",
      properties: {
        status: { type: "boolean" },
        message: { type: "string" },
        question_id: { type: "integer" },
      },
    },
  },
  description: "Create a new question",
  tags: ["questions"],
  summary: "Create Question",
  security: [{ bearerAuth: [] }],
};

// Create Coding Question Schema
const createCodingQuestionSchema = {
  body: {
    type: "object",
    properties: {
      question_name: { type: "string" },
      question_description: { type: "string" },
      difficulty: { type: "string" },
      score: { type: "string" },
      question_type: { type: "integer" },
      category: { type: "array", items: { type: "integer" } },
      sub_category: { type: "array", items: { type: "integer" } },
      coding: {
        type: "object",
        properties: {
          sample_test_cases: {
            type: "array",
            items: {
              type: "object",
              properties: {
                input: { type: "string" },
                output: { type: "string" },
                explanation: { type: "string" },
              },
            },
          },
          constraints: { type: "string" },
          input_description: { type: "string" },
          output_description: { type: "string" },
          tags: { type: "string" },
          test_cases: {
            type: "array",
            items: {
              type: "object",
              properties: {
                input: { type: "string" },
                output: { type: "string" },
              },
            },
          },
          stubs: { type: "array" },
        },
      },
    },
    required: [
      "question_name",
      "question_description",
      "difficulty",
      "score",
      "question_type",
      "coding",
    ],
  },
  response: {
    201: {
      type: "object",
      properties: {
        status: { type: "boolean" },
        message: { type: "string" },
        question_id: { type: "integer" },
      },
    },
  },
  description: "Create a new coding question",
  tags: ["questions"],
  summary: "Create Coding Question",
  security: [{ bearerAuth: [] }],
};

// Get Random Questions Schema
const getRandomQuestionsSchema = {
  params: {
    type: "object",
    properties: {
      questionType: { type: "string" },
    },
    required: ["questionType"],
  },
  querystring: {
    type: "object",
    properties: {
      duration: { type: "string", default: "1:00" },
      count: { type: "integer" },
      difficulty: { type: "integer" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        questions: { type: "array" },
        metadata: {
          type: "object",
          properties: {
            questionType: { type: "string" },
            duration: { type: "string" },
            count: { type: ["integer", "null"] },
            difficulty: { type: ["integer", "null"] },
          },
        },
      },
    },
  },
  description: "Get random questions by type",
  tags: ["questions"],
  summary: "Get Random Questions",
  security: [{ bearerAuth: [] }],
};

// Get MCQ Categories Schema
const getMcqCategoriesSchema = {
  querystring: {
    type: "object",
    properties: {
      question_type: { type: "integer", default: 2 },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        status: { type: "boolean" },
        data: { type: "object" },
      },
    },
  },
  description: "Get MCQ categories",
  tags: ["questions"],
  summary: "Get MCQ Categories",
  security: [{ bearerAuth: [] }],
};

// Download Questions Schema
const downloadQuestionsSchema = {
  params: {
    type: "object",
    properties: {
      questionType: { type: "string" },
    },
    required: ["questionType"],
  },
  querystring: {
    type: "object",
    properties: {
      format: { type: "string", default: "csv" },
      filters: { type: "string" },
    },
  },
  response: {
    200: {
      type: "string",
      description: "File download response",
    },
  },
  description: "Download questions by type",
  tags: ["questions"],
  summary: "Download Questions",
  security: [{ bearerAuth: [] }],
};

// Mark Question Answered Schema
const markQuestionAnsweredSchema = {
  params: {
    type: "object",
    properties: {
      questionId: { type: "integer" },
      candidateId: { type: "integer" },
    },
    required: ["questionId", "candidateId"],
  },
  body: {
    type: "object",
    properties: {
      answer: { type: "string" },
      time_taken: { type: "string" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        status: { type: "boolean" },
        message: { type: "string" },
      },
    },
  },
  description: "Mark question as answered by candidate",
  tags: ["questions"],
  summary: "Mark Question Answered",
  security: [{ bearerAuth: [] }],
};

// Get Question Details Schema
const getQuestionDetailsSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        status: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            question_id: { type: "integer" },
            question_name: { type: "string" },
            question_description: { type: "string" },
            score: { type: "integer" },
            level: { type: "integer" },
            question_type: { type: "integer" },
            category: { type: "array", items: { type: "integer" } },
            sub_category: { type: "array", items: { type: "integer" } },
            is_public: { type: "boolean" },
            stimulus: { type: ["string", "null"] },
            extra_data: { type: "object" },
            created_by: { type: "integer" },
          },
        },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Get question details",
  tags: ["questions"],
  summary: "Get Question Details",
  security: [{ bearerAuth: [] }],
};

// Update Question Schema
const updateQuestionSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  body: {
    type: "object",
    properties: {
      question_name: { type: "string" },
      question_description: { type: "string" },
      difficulty: { type: "string" },
      score: { type: "string" },
      question_type: { type: "integer" },
      category: { type: "array", items: { type: "integer" } },
      sub_category: { type: "array", items: { type: "integer" } },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        status: { type: "boolean" },
        message: { type: "string" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update question",
  tags: ["questions"],
  summary: "Update Question",
  security: [{ bearerAuth: [] }],
};

// Delete Question Schema
const deleteQuestionSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        status: { type: "boolean" },
        message: { type: "string" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Delete question",
  tags: ["questions"],
  summary: "Delete Question",
  security: [{ bearerAuth: [] }],
};

export {
  getQuestionsSchema,
  createQuestionSchema,
  createCodingQuestionSchema,
  getRandomQuestionsSchema,
  getMcqCategoriesSchema,
  downloadQuestionsSchema,
  markQuestionAnsweredSchema,
  getQuestionDetailsSchema,
  updateQuestionSchema,
  deleteQuestionSchema,
};
