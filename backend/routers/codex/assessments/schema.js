const getAssessmentsSchema = {
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", minimum: 1, default: 1 },
      pageSize: { type: "integer", minimum: 1, maximum: 100, default: 10 },
      cursor: { type: "integer" },
      assessment_start_time_from: { type: "string", format: "date-time" },
      assessment_start_time_to: { type: "string", format: "date-time" },
      assessment_end_time_from: { type: "string", format: "date-time" },
      assessment_end_time_to: { type: "string", format: "date-time" },
      assessment_status: { type: "string" },
      assessment_type: { type: "integer" },
      search: { type: "string" },
      sortBy: { type: "string" },
      sortOrder: { type: "string", enum: ["asc", "desc"], default: "asc" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        assessments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              assessment_id: { type: "integer" },
              assessment_summary: {
                type: "object",
                properties: {
                  total_candidates: { type: "integer" },
                  not_started: { type: "integer" },
                  started: { type: "integer" },
                  passed: { type: "integer" },
                  failed: { type: "integer" },
                },
              },
              assessment_status: { type: "string" },
              assessment_type: { type: "integer" },
              is_active: { type: "boolean" },
              selected_question: { type: "integer" },
              assessment_name: { type: "string" },
              assessment_min_percentage: { type: "integer" },
              assessment_duration: { type: "string" },
              assessment_start_time: { type: "string" },
              assessment_end_time: { type: "string" },
              hex_token: { type: "string" },
              is_proctored: { type: "boolean" },
              show_result: { type: "boolean" },
              instructions: { type: ["string", "null"] },
              languages: { type: "array", items: { type: "string" } },
            },
          },
        },
        pagination: {
          type: "object",
          properties: {
            total: { type: "integer" },
            page: { type: "integer" },
            pageSize: { type: "integer" },
            nextCursor: { type: ["integer", "null"] },
            previousCursor: { type: ["integer", "null"] },
          },
        },
        filters: { type: "object" },
        sorting: { type: "object" },
      },
    },
  },
  description: "Get all assessments with filtering and sorting",
  tags: ["assessments"],
  summary: "Get All Assessments",
  security: [{ bearerAuth: [] }],
};

const getAssessmentDetailsSchema = {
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
        assessment: {
          type: "object",
          properties: {
            assessment_id: { type: "integer" },
            pass_count: { type: "integer" },
            fail_count: { type: "integer" },
            not_started_count: { type: "integer" },
            started_count: { type: "integer" },
            total_candidates: { type: "integer" },
            assessment_type: { type: "integer" },
            created_by: { type: "string" },
            child_assessment: { type: "array", items: { type: "integer" } },
            is_active: { type: "boolean" },
            assessment_name: { type: "string" },
            assessment_min_percentage: { type: "integer" },
            assessment_duration: { type: "string" },
            assessment_start_time: { type: "string" },
            assessment_end_time: { type: "string" },
            hex_token: { type: "string" },
            is_proctored: { type: "boolean" },
            instructions: { type: ["string", "null"] },
            assessment_status: { type: "integer" },
            organization: { type: "integer" },
            parent: { type: ["integer", "null"] },
            question_set: { type: "array", items: { type: "integer" } },
            allowed_lang: { type: "array", items: { type: "string" } },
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
  description: "Get assessment details",
  tags: ["assessments"],
  summary: "Get Assessment Details",
  security: [{ bearerAuth: [] }],
};

const getAssessmentCandidatesSchema = {
  params: {
    type: "object",
    properties: {
      assessmentId: { type: "integer" },
    },
    required: ["assessmentId"],
  },
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", minimum: 1, default: 1 },
      pageSize: { type: "integer", minimum: 1, maximum: 100, default: 10 },
      cursor: { type: "integer" },
      search: { type: "string" },
      status: { type: "integer" },
      score_from: { type: "number" },
      score_to: { type: "number" },
      submission_time_from: { type: "string", format: "date-time" },
      submission_time_to: { type: "string", format: "date-time" },
      sortBy: { type: "string" },
      sortOrder: { type: "string", enum: ["asc", "desc"], default: "asc" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        candidates: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              username: { type: "string" },
              email: { type: "string" },
              time_taken: { type: "integer" },
              percentage: { type: ["number", "null"] },
              is_any_submitted: { type: "boolean" },
              deleted_by_cascade: { type: "boolean" },
              status: { type: "integer" },
              warning_count: { type: "integer" },
              score: { type: "string" },
              result_status: { type: "integer" },
              candidate_id: { type: "integer" },
              assessment_id: { type: "integer" },
            },
          },
        },
        pagination: {
          type: "object",
          properties: {
            total: { type: "integer" },
            page: { type: "integer" },
            pageSize: { type: "integer" },
            nextCursor: { type: ["integer", "null"] },
            previousCursor: { type: ["integer", "null"] },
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
  description: "Get assessment candidates with filtering",
  tags: ["assessments"],
  summary: "Get Assessment Candidates",
  security: [{ bearerAuth: [] }],
};

const getAssessmentQuestionsSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", minimum: 1, default: 1 },
      pageSize: { type: "integer", minimum: 1, maximum: 100, default: 10 },
      cursor: { type: "integer" },
      sortBy: { type: "string" },
      sortOrder: { type: "string", enum: ["asc", "desc"], default: "asc" },
    },
  },
  response: {
    200: {
      type: "object",
    },
  },
  description: "Get assessment questions",
  tags: ["assessments"],
  summary: "Get Assessment Questions",
  security: [{ bearerAuth: [] }],
};

const getCandidateDetailsSchema = {
  params: {
    type: "object",
    properties: {
      assessmentId: { type: "integer" },
      candidateId: { type: "integer" },
    },
    required: ["assessmentId", "candidateId"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        candidate: {
          type: "object",
          properties: {
            username: { type: "string" },
            email: { type: "string" },
            date_joined: { type: "string" },
            mobile_number: { type: "string" },
            assessment_name: { type: "string" },
            candidate_start_time: { type: ["string", "null"] },
            candidate_end_time: { type: ["string", "null"] },
            result_status: { type: "integer" },
            total_questions: { type: "integer" },
            attempted_questions: { type: "integer" },
            not_attempted_questions: { type: "integer" },
            warning_count: { type: "integer" },
            score: { type: "string" },
            percentage: { type: ["number", "null"] },
            is_proctored: { type: "boolean" },
            profile_image: { type: "string" },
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
  description: "Get candidate details",
  tags: ["assessments"],
  summary: "Get Candidate Details",
  security: [{ bearerAuth: [] }],
};

// MISSING SCHEMA - Assessment Candidate Details (different from above)
const getAssessmentCandidateDetailsSchema = {
  params: {
    type: "object",
    properties: {
      assessmentId: { type: "integer" },
      candidateId: { type: "integer" },
    },
    required: ["assessmentId", "candidateId"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "object",
          properties: {
            candidate_info: {
              type: "object",
              properties: {
                username: { type: "string" },
                email: { type: "string" },
                mobile_number: { type: "string" },
                profile_image: { type: "string" },
              },
            },
            assessment_info: {
              type: "object",
              properties: {
                assessment_name: { type: "string" },
                assessment_duration: { type: "string" },
                total_questions: { type: "integer" },
                passing_percentage: { type: "integer" },
              },
            },
            performance: {
              type: "object",
              properties: {
                score: { type: "string" },
                percentage: { type: "number" },
                time_taken: { type: "string" },
                result_status: { type: "integer" },
                attempted_questions: { type: "integer" },
                not_attempted_questions: { type: "integer" },
                warning_count: { type: "integer" },
              },
            },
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
  description: "Get detailed candidate assessment performance",
  tags: ["assessments"],
  summary: "Get Assessment Candidate Details",
  security: [{ bearerAuth: [] }],
};

const createAssessmentSchema = {
  body: {
    type: "object",
    properties: {
      assessment_name: { type: "string" },
      assessment_type: { type: "integer" },
      assessment_duration: { type: "string" },
      percentage: { type: "integer", minimum: 0, maximum: 100 },
      flexi_end: { type: "boolean" },
      proctoring: { type: "boolean" },
      auto_select: { type: "boolean" },
      selected_questions: {
        type: "array",
        items: { type: "integer" },
        minItems: 1,
      },
      assessment_start_time: { type: "string", format: "date-time" },
      assessment_end_time: { type: "string", format: "date-time" },
      instructions: { type: "string" },
      show_result: { type: "boolean" },
      languages: { type: "array", items: { type: "string" } },
    },
    required: [
      "assessment_name",
      "assessment_type",
      "assessment_duration",
      "percentage",
      "selected_questions",
      "assessment_start_time",
      "assessment_end_time",
    ],
  },
  response: {
    201: {
      type: "object",
      properties: {
        message: { type: "string" },
        assessmentId: { type: "integer" },
      },
    },
  },
  description: "Create a new assessment",
  tags: ["assessments"],
  summary: "Create Assessment",
  security: [{ bearerAuth: [] }],
};

const updateAssessmentSchema = {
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
      assessment_name: { type: "string" },
      assessment_duration: { type: "string" },
      assessment_min_percentage: { type: "integer", minimum: 0, maximum: 100 },
      is_proctored: { type: "boolean" },
      assessment_start_time: { type: "string", format: "date-time" },
      assessment_end_time: { type: "string", format: "date-time" },
      instructions: { type: "string" },
      show_result: { type: "boolean" },
      languages: { type: "array", items: { type: "string" } },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
        assessmentId: { type: "integer" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update an existing assessment",
  tags: ["assessments"],
  summary: "Update Assessment",
  security: [{ bearerAuth: [] }],
};

const cloneAssessmentSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        message: { type: "string" },
        assessmentId: { type: "integer" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Clone an existing assessment",
  tags: ["assessments"],
  summary: "Clone Assessment",
  security: [{ bearerAuth: [] }],
};

const deleteAssessmentSchema = {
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
  description: "Delete an assessment",
  tags: ["assessments"],
  summary: "Delete Assessment",
  security: [{ bearerAuth: [] }],
};

const addQuestionsSchema = {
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
      question_ids: {
        type: "array",
        items: { type: "integer" },
        minItems: 1,
      },
    },
    required: ["question_ids"],
  },
  response: {
    201: {
      type: "object",
      properties: {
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
  description: "Add questions to an assessment",
  tags: ["assessments"],
  summary: "Add Questions to Assessment",
  security: [{ bearerAuth: [] }],
};

// MISSING SCHEMA - Add Random Questions
const addRandomQuestionsSchema = {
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
      count: { type: "integer", minimum: 1 },
      category_ids: { type: "array", items: { type: "integer" } },
      difficulty_level: { type: "integer", minimum: 1, maximum: 5 },
      question_type: { type: "integer" },
    },
    required: ["count"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        message: { type: "string" },
        added_questions: { type: "integer" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Add random questions to an assessment",
  tags: ["assessments"],
  summary: "Add Random Questions to Assessment",
  security: [{ bearerAuth: [] }],
};

const removeQuestionsSchema = {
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
      question_ids: {
        type: "array",
        items: { type: "integer" },
        minItems: 1,
      },
    },
    required: ["question_ids"],
  },
  response: {
    200: {
      type: "object",
      properties: {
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
  description: "Remove questions from an assessment",
  tags: ["assessments"],
  summary: "Remove Questions from Assessment",
  security: [{ bearerAuth: [] }],
};

// MISSING SCHEMAS - Additional routes found in your code

// Assessment Statistics Schema
const getAssessmentStatsSchema = {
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
        stats: {
          type: "object",
          properties: {
            total_candidates: { type: "integer" },
            completed_assessments: { type: "integer" },
            pass_percentage: { type: "number" },
            average_score: { type: "number" },
            average_time_taken: { type: "string" },
          },
        },
      },
    },
  },
  description: "Get assessment statistics",
  tags: ["assessments"],
  summary: "Get Assessment Statistics",
  security: [{ bearerAuth: [] }],
};

// Assessment Results Schema
const getAssessmentResultsSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", minimum: 1, default: 1 },
      pageSize: { type: "integer", minimum: 1, maximum: 100, default: 10 },
      export_format: { type: "string", enum: ["csv", "excel", "pdf"] },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        results: {
          type: "array",
          items: {
            type: "object",
            properties: {
              candidate_name: { type: "string" },
              candidate_email: { type: "string" },
              score: { type: "number" },
              percentage: { type: "number" },
              time_taken: { type: "string" },
              status: { type: "string" },
              submission_date: { type: "string" },
            },
          },
        },
        pagination: {
          type: "object",
          properties: {
            total: { type: "integer" },
            page: { type: "integer" },
            pageSize: { type: "integer" },
          },
        },
      },
    },
  },
  description: "Get assessment results",
  tags: ["assessments"],
  summary: "Get Assessment Results",
  security: [{ bearerAuth: [] }],
};

// Invite Candidates Schema
const inviteCandidatesSchema = {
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
      candidate_emails: {
        type: "array",
        items: { type: "string", format: "email" },
        minItems: 1,
      },
      send_email: { type: "boolean", default: true },
      email_template: { type: "string" },
    },
    required: ["candidate_emails"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        message: { type: "string" },
        invited_count: { type: "integer" },
        failed_invitations: { type: "array", items: { type: "string" } },
      },
    },
  },
  description: "Invite candidates to an assessment",
  tags: ["assessments"],
  summary: "Invite Candidates",
  security: [{ bearerAuth: [] }],
};

// Activate/Deactivate Assessment Schema
const toggleAssessmentStatusSchema = {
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
      is_active: { type: "boolean" },
    },
    required: ["is_active"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
        status: { type: "boolean" },
      },
    },
  },
  description: "Activate or deactivate an assessment",
  tags: ["assessments"],
  summary: "Toggle Assessment Status",
  security: [{ bearerAuth: [] }],
};

export {
  getAssessmentsSchema,
  getAssessmentDetailsSchema,
  getAssessmentCandidatesSchema,
  getAssessmentCandidateDetailsSchema,
  getAssessmentQuestionsSchema,
  getCandidateDetailsSchema,
  createAssessmentSchema,
  updateAssessmentSchema,
  cloneAssessmentSchema,
  deleteAssessmentSchema,
  addQuestionsSchema,
  addRandomQuestionsSchema,
  removeQuestionsSchema,
  getAssessmentStatsSchema,
  getAssessmentResultsSchema,
  inviteCandidatesSchema,
  toggleAssessmentStatusSchema,
};
