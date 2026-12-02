import {
  advanceCandidateStageSchema,
  advanceSpecificStageSchema,
  skipStageSchema,
  advanceLevelSchema,
  skipLevelSchema,
} from "./progressSchemas.js";

// Re-export the progress schemas
export {
  advanceCandidateStageSchema,
  advanceSpecificStageSchema,
  skipStageSchema,
  advanceLevelSchema,
  skipLevelSchema,
};

/**
 * Presigned upload URL schemas
 */
export const presignResumeUploadSchema = {
  params: {
    type: 'object',
    properties: { jobId: { type: 'integer' } },
    required: ['jobId'],
  },
  body: {
    type: 'object',
    properties: {
      filename: { type: 'string' },
      mimeType: { type: 'string' },
      size: { type: 'integer', description: 'File size in bytes' },
    },
    required: ['filename', 'mimeType', 'size'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        uploadUrl: { type: 'string', description: 'SAS URL — PUT the file directly here' },
        blobName: { type: 'string', description: 'Use this in the confirm call' },
        expiresAt: { type: 'string', format: 'date-time' },
        uploadToken: { type: 'string', description: 'HMAC token to pass in the confirm call' },
        tokenExpiry: { type: 'integer', description: 'Token expiry timestamp (ms)' },
      },
    },
  },
};

export const confirmResumeUploadSchema = {
  params: {
    type: 'object',
    properties: { jobId: { type: 'integer' } },
    required: ['jobId'],
  },
  body: {
    type: 'object',
    properties: {
      blobName: { type: 'string', description: 'blobName returned from the presign endpoint' },
      originalName: { type: 'string' },
      mimeType: { type: 'string' },
      size: { type: 'integer' },
      uploadToken: { type: 'string', description: 'HMAC token from presign response' },
      tokenExpiry: { type: 'integer', description: 'Token expiry timestamp from presign response' },
    },
    required: ['blobName', 'originalName', 'mimeType'],
  },
  response: {
    202: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        processingId: { type: 'integer' },
        status: { type: 'string' },
        candidateId: { type: 'integer' },
      },
    },
  },
};

export const addCandidateSchema = {
  params: {
    type: "object",
    properties: {
      jobId: { type: "integer" },
    },
    required: ["jobId"],
  },
  body: {
    type: "object",
    properties: {
      firstName: { type: "string" },
      lastName: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string" },
      experience: { type: "number" },
      skills: { type: "string" },
      education: { type: "string" },
      currentCompany: { type: "string" },
      currentPosition: { type: "string" },
      expectedSalary: { type: "number" },
      notes: { type: "string" },
      hiringFlowId: { type: "integer" }, // Added hiringFlowId for specifying which flow to use
    },
    required: ["firstName", "lastName", "email"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        message: { type: "string" },
        candidate: {
          type: "object",
          properties: {
            id: { type: "integer" },
            jobId: { type: "integer" },
            userId: { type: "integer" },
            stage: { type: "string" },
            riskStatus: { type: "string" },
            experience: { type: "number" },
            skills: { type: "string" },
            education: { type: "string" },
            currentCompany: { type: "string" },
            currentPosition: { type: "string" },
            expectedSalary: { type: "number" },
            notes: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            // Add progress tracking info to the response
            progress: {
              type: "object",
              nullable: true,
              properties: {
                id: { type: "integer" },
                status: { type: "string" },
                currentStageId: { type: "integer", nullable: true },
              },
            },
          },
        },
      },
    },
  },
  description: "Add a candidate to a job",
  tags: ["candidates"],
  summary: "Add Candidate to Job",
  security: [{ bearerAuth: [] }],
};

export const addCandidateWithResumeSchema = {
  params: {
    type: "object",
    properties: {
      jobId: { type: "integer" },
    },
    required: ["jobId"],
  },
  querystring: {
    type: "object",
    properties: {
      hiringFlowId: { type: "integer" }, // Added hiringFlowId for specifying which flow to use
    },
  },
  consumes: ["multipart/form-data"],
  response: {
    201: {
      type: "object",
      properties: {
        message: { type: "string" },
        candidate: {
          type: "object",
          properties: {
            id: { type: "integer" },
            jobId: { type: "integer" },
            userId: { type: "integer" },
            stage: { type: "string" },
            riskStatus: { type: "string" },
            experience: { type: "number" },
            skills: { type: "string" },
            education: { type: "string" },
            currentCompany: { type: "string" },
            currentPosition: { type: "string" },
            expectedSalary: { type: "number" },
            notes: { type: "string" },
            resumeId: { type: "integer" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            user: {
              type: "object",
              properties: {
                id: { type: "integer" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                email: { type: "string" },
                phone: { type: "string" },
              },
            },
            job: {
              type: "object",
              properties: {
                id: { type: "integer" },
                title: { type: "string" },
              },
            },
          },
        },
      },
    },
  },
  description: "Add a candidate to a job with resume upload",
  tags: ["candidates"],
  summary: "Add Candidate to Job with Resume",
  security: [{ bearerAuth: [] }],
};

export const getCandidateProcessingStatusSchema = {
  params: {
    type: "object",
    properties: {
      candidateId: { type: "integer" },
    },
    required: ["candidateId"],
  },
  description: "Get resume processing status for a specific candidate",
  tags: ["candidates"],
  summary: "Get Candidate Processing Status",
  security: [
    {
      bearerAuth: [],
    },
  ],
  response: {
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

export const getResumeProcessingStatusSchema = {
  description: "Get the status of a resume processing job",
  tags: ["candidates"],
  summary: "Retrieve resume processing status",
  security: [{ bearerAuth: [] }], // Requires authentication
  params: {
    type: "object",
    required: ["queueId"],
    properties: {
      queueId: {
        type: "string",
        description: "The ID of the analysis queue entry",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        queueId: { type: "number" },
        status: {
          type: "string",
          enum: ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "DUPLICATE"],
        },
        bullJobStatus: { type: "string" },
        progress: { type: "number" },
        error: { type: "string" },
        candidateId: { type: "number" },
        attachment: {
          type: "object",
          properties: {
            id: { type: "number" },
            name: { type: "string" },
          },
        },
        createdAt: { type: "string", format: "date-time" },
        startedAt: { type: "string", format: "date-time" },
        completedAt: { type: "string", format: "date-time" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    409: {
      type: "object",
      properties: {
        status: { type: "string" },
        message: { type: "string" },
        queueId: { type: "number" },
        originalCandidate: {
          type: "object",
          properties: {
            id: { type: "number" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" },
          },
        },
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
        message: { type: "string" },
      },
    },
  },
};

// Schema for getting candidates with filtering and search
export const getCandidatesSchema = {
  description: "Get candidates for a job with filtering and search",
  tags: ["candidates"],
  summary: "Retrieve candidates with filtering options",
  security: [{ bearerAuth: [] }], // Requires authentication
  params: {
    type: "object",
    required: ["jobId"],
    properties: {
      jobId: {
        type: "integer",
        description: "The ID of the job",
      },
    },
  },
  querystring: {
    type: "object",
    properties: {
      search: {
        type: "string",
        description: "Search across name, email, company, position, and skills",
      },
      stageStatus: { type: "string", description: "Filter by stage status" },
      riskStatus: { type: "string", description: "Filter by risk status" },
      currentStage: { type: "string", description: "Filter by current stage" },
      hiringStage: { 
        type: "string", 
        description: "Filter candidates currently in a specific hiring stage (e.g., SOURCING, SCREENING, INTERVIEW)" 
      },
      progressStatus: {
        type: "string",
        description:
          "Filter by progress status (IN_PROGRESS, COMPLETED, FAILED, etc.)",
      },
      sortBy: {
        type: "string",
        default: "createdAt",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "desc",
        description: "Sort direction",
      },
      page: { type: "integer", default: 1, description: "Page number" },
      limit: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      appliedDateFrom: {
        type: "string",
        format: "date-time",
        description: "Filter jobs with expiry date from this date (YYYY-MM-DD)",
      },
      appliedDateTo: {
        type: "string",
        format: "date-time",
        description:
          "Filter jobs with expiry date until this date (YYYY-MM-DD)",
      },
    },
  },
  response: {
    404: {
      description: "Job not found",
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      description: "Server error",
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

// Schema for getting a candidate by ID
export const getCandidateSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "string" },
    },
    required: ["id"],
  },
  response: {
    404: {
      type: "object",
      properties: {
        message: { type: "string" },
      },
    },
  },
  description: "Get a candidate by ID",
  tags: ["candidates"],
  summary: "Get Candidate",
  security: [{ bearerAuth: [] }],
};

// Schema for updating a candidate
export const CandidateUpdateSchema = {
  type: "object",
  properties: {
    firstName: { type: "string" },
    lastName: { type: "string" },
    email: { type: "string", format: "email" },
    phone: { type: "string" },
    skills: { type: "string" },
    education: { type: "string" },
    currentCompany: { type: "string" },
    currentPosition: { type: "string" },
    expectedSalary: { type: "number" },
    notes: { type: "string" },
    stageStatus: { type: "string" },
    currentStage: { type: "string" },
    // Progress tracking related fields
    progressStatus: {
      type: "string",
      enum: [
        "NOT_STARTED",
        "IN_PROGRESS",
        "COMPLETED",
        "SKIPPED",
        "FAILED",
        "REJECTED",
      ],
    },
    stageId: { type: "integer" },
    levelId: { type: "integer" },
    stageScore: { type: "number" },
    feedbackNotes: { type: "string" },
    rejectionReason: { type: "string" },
    autoAdvance: { type: "boolean" },
  },
  // No required fields for updates as they are all optional
};

// Schema for the update candidate endpoint
export const updateCandidateSchema = {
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
      firstName: { type: "string" },
      lastName: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string" },
      skills: { type: "string" },
      education: { type: "string" },
      currentCompany: { type: "string" },
      currentPosition: { type: "string" },
      expectedSalary: { type: "number" },
      notes: { type: "string" },
      stageStatus: { type: "string" },
      currentStage: { type: "string" },
      // Progress tracking related fields
      progressStatus: {
        type: "string",
        enum: [
          "NOT_STARTED",
          "IN_PROGRESS",
          "COMPLETED",
          "SKIPPED",
          "FAILED",
          "REJECTED",
        ],
      },
      stageId: { type: "integer" },
      levelId: { type: "integer" },
      stageScore: { type: "number" },
      feedbackNotes: { type: "string" },
      rejectionReason: { type: "string" },
      autoAdvance: { type: "boolean" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        jobId: { type: "integer" },
        firstName: { type: "string" },
        lastName: { type: "string" },
        email: { type: "string" },
        // Include other candidate fields
        progress: {
          type: "object",
          nullable: true,
          properties: {
            id: { type: "integer" },
            status: { type: "string" },
            currentStageId: { type: "integer", nullable: true },
          },
        },
      },
    },
  },
};

// Schema for deleting a candidate
export const deleteCandidateSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "string" },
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
        message: { type: "string" },
      },
    },
  },
  description: "Delete a candidate",
  tags: ["candidates"],
  summary: "Delete Candidate",
  security: [{ bearerAuth: [] }],
};

// Schema for getting candidate progress by ID
export const getCandidateProgressSchema = {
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
        id: { type: "integer" },
        jobUserId: { type: "integer" },
        hiringFlowId: { type: "integer" },
        status: { type: "string" },
        currentStageId: { type: "integer", nullable: true },
        startedAt: { type: "string", format: "date-time" },
        completedAt: { type: "string", format: "date-time", nullable: true },
        overallScore: { type: "number", nullable: true },
        rejectionReason: { type: "string", nullable: true },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
        candidate: {
          type: "object",
          properties: {
            id: { type: "integer" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" },
            // Other candidate fields...
          },
        },
        hiringFlow: {
          type: "object",
          properties: {
            id: { type: "integer" },
            name: { type: "string" },
            // Other hiring flow fields...
          },
        },
        currentStage: {
          type: "object",
          nullable: true,
          properties: {
            id: { type: "integer" },
            stageName: { type: "string" },
            stageOrder: { type: "integer" },
          },
        },
        stageProgressItems: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              stageId: { type: "integer" },
              status: { type: "string" },
              startedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              completedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              stageScore: { type: "number", nullable: true },
              stage: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  stageName: { type: "string" },
                  stageOrder: { type: "integer" },
                },
              },
              attempts: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    status: { type: "string" },
                    attemptScore: { type: "number", nullable: true },
                    summaryFeedback: { type: "string", nullable: true },
                    feedbackVisibility: { type: "string" },
                    startedAt: { type: "string", format: "date-time" },
                    completedAt: {
                      type: "string",
                      format: "date-time",
                      nullable: true,
                    },
                    timeSpentSeconds: { type: "integer", nullable: true },
                    rawData: {
                      type: "object",
                      additionalProperties: true,
                      nullable: true,
                    },
                    processedData: {
                      type: "object",
                      additionalProperties: true,
                      nullable: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

// Schema for getting candidates by stage in a hiring flow
export const getCandidatesByStageSchema = {
  description: "Get candidates for a specific stage in a hiring flow",
  tags: ["candidates", "hiring-flow"],
  summary: "Retrieve candidates currently in a specific stage",
  security: [{ bearerAuth: [] }], // Requires authentication
  params: {
    type: "object",
    required: ["hiringFlowId", "stageId"],
    properties: {
      hiringFlowId: {
        type: "integer",
        description: "The ID of the hiring flow",
      },
      stageId: {
        type: "integer",
        description: "The ID of the stage within the hiring flow",
      },
    },
  },
  querystring: {
    type: "object",
    properties: {
      sortBy: {
        type: "string",
        default: "createdAt",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "desc",
        description: "Sort direction",
      },
      page: { type: "integer", default: 1, description: "Page number" },
      limit: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        total: {
          type: "integer",
          description: "Total number of candidates in this stage",
        },
        page: { type: "integer", description: "Current page number" },
        limit: { type: "integer", description: "Number of items per page" },
        stageName: { type: "string", description: "The name of the stage" },
        stageType: { type: "string", description: "The type of the stage" },
        stageOrder: {
          type: "integer",
          description: "The order of the stage in the flow",
        },
        candidates: {
          type: "array",
          items: {
            type: "object",
            properties: {
              stageProgressId: {
                type: "integer",
                description: "ID of the stage progress record",
              },
              stageStatus: {
                type: "string",
                description: "Status in this stage",
              },
              startedAt: {
                type: "string",
                format: "date-time",
                description: "When the candidate started this stage",
              },
              completedAt: {
                type: "string",
                format: "date-time",
                description: "When the candidate completed this stage",
              },
              stageScore: {
                type: "number",
                description: "Score achieved in this stage",
              },
              feedbackNotes: {
                type: "string",
                description: "Feedback provided for this stage",
              },
              progressId: {
                type: "integer",
                description: "ID of the overall progress record",
              },
              progressStatus: {
                type: "string",
                description: "Overall progress status",
              },
              candidate: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  jobId: { type: "integer" },
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  email: { type: "string" },
                  phone: { type: "string" },
                  skills: { type: "string" },
                  education: { type: "string" },
                  currentCompany: { type: "string" },
                  currentPosition: { type: "string" },
                  experience: { type: "integer" },
                  expectedSalary: { type: "integer" },
                  stageStatus: { type: "string" },
                  riskStatus: { type: "string" },
                  jobFitScore: { type: "integer" },
                  job: {
                    type: "object",
                    properties: {
                      id: { type: "integer" },
                      title: { type: "string" },
                    },
                  },
                },
              },
              attempts: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    status: { type: "string" },
                    startedAt: { type: "string", format: "date-time" },
                    completedAt: { type: "string", format: "date-time" },
                    attemptScore: { type: "number" },
                    summaryFeedback: { type: "string" },
                    bestAttempt: {
                      type: "object",
                      properties: {
                        id: { type: "integer" },
                        status: { type: "string" },
                        score: { type: "number" },
                        startedAt: { type: "string", format: "date-time" },
                        completedAt: { type: "string", format: "date-time" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    404: {
      description: "Hiring flow or stage not found",
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      description: "Server error",
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

// Schema for getting candidate statistics for a job
export const getCandidateStatisticsSchema = {
  description: "Get candidate statistics by stage for a job",
  tags: ["candidates", "analytics"],
  summary: "Retrieve statistics about candidates in the hiring flow for a job",
  security: [{ bearerAuth: [] }], // Requires authentication
  params: {
    type: "object",
    required: ["jobId"],
    properties: {
      jobId: {
        type: "integer",
        description: "The ID of the job",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        jobId: { type: "integer", description: "The ID of the job" },
        jobTitle: { type: "string", description: "The title of the job" },
        hiringFlowId: {
          type: "integer",
          description: "The ID of the hiring flow",
        },
        hiringFlowName: {
          type: "string",
          description: "The name of the hiring flow",
        },
        overallStats: {
          type: "object",
          properties: {
            totalCandidates: {
              type: "integer",
              description: "Total number of candidates for this job",
            },
            completedAllStages: {
              type: "integer",
              description: "Number of candidates who have completed all stages",
            },
            inProgress: {
              type: "integer",
              description: "Number of candidates currently in progress",
            },
            rejected: {
              type: "integer",
              description: "Number of candidates who have been rejected",
            },
            completionRate: {
              type: "integer",
              description:
                "Percentage of candidates who have completed all stages",
            },
          },
        },
        stageStats: {
          type: "array",
          items: {
            type: "object",
            properties: {
              stageId: { type: "integer", description: "The ID of the stage" },
              stageName: {
                type: "string",
                description: "The name of the stage",
              },
              stageOrder: {
                type: "integer",
                description: "The order of the stage in the flow",
              },
              stageType: {
                type: "string",
                description: "The type of the stage",
              },
              counts: {
                type: "object",
                properties: {
                  notStarted: {
                    type: "integer",
                    description:
                      "Number of candidates who have not started this stage",
                  },
                  inProgress: {
                    type: "integer",
                    description: "Number of candidates currently in this stage",
                  },
                  completed: {
                    type: "integer",
                    description:
                      "Number of candidates who have completed this stage",
                  },
                  failed: {
                    type: "integer",
                    description:
                      "Number of candidates who have failed this stage",
                  },
                  total: {
                    type: "integer",
                    description: "Total number of candidates in this stage",
                  },
                },
              },
              percentages: {
                type: "object",
                properties: {
                  notStarted: {
                    type: "integer",
                    description:
                      "Percentage of candidates who have not started this stage",
                  },
                  inProgress: {
                    type: "integer",
                    description:
                      "Percentage of candidates currently in this stage",
                  },
                  completed: {
                    type: "integer",
                    description:
                      "Percentage of candidates who have completed this stage",
                  },
                  failed: {
                    type: "integer",
                    description:
                      "Percentage of candidates who have failed this stage",
                  },
                },
              },
              conversionRate: {
                type: "integer",
                description:
                  "Percentage of candidates who entered this stage and completed it",
              },
              avgTimeInStage: {
                type: "object",
                properties: {
                  ms: {
                    type: "integer",
                    description:
                      "Average time spent in this stage in milliseconds",
                  },
                  readableTime: {
                    type: "string",
                    description: "Human-readable format of average time spent",
                  },
                },
              },
            },
          },
        },
      },
    },
    404: {
      description: "Job or hiring flow not found",
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      description: "Server error",
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

// Schema for checking if an email is already associated with a job
export const checkEmailExistsSchema = {
  description: "Check if an email is already associated with a job",
  tags: ["candidates"],
  summary: "Check email availability",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    required: ["jobId"],
    properties: {
      jobId: { type: "string", description: "The ID of the job to check" },
    },
  },
  querystring: {
    type: "object",
    required: ["email"],
    properties: {
      email: {
        type: "string",
        format: "email",
        description: "The email to check",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        exists: { type: "boolean" },
        message: { type: "string" },
        candidate: {
          type: "object",
          properties: {
            id: { type: "number" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            stageStatus: { type: "string" },
          },
        },
      },
      required: ["exists", "message"],
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

export const getCandidateStageDetailsSchema = {
  description: "Get details for a specific stage in a candidate's progress",
  tags: ["candidates", "progress"],
  summary: "Get Candidate Stage Details",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    properties: {
      id: { type: "integer", description: "Candidate ID" },
      stageId: { type: "integer", description: "Stage ID" },
    },
    required: ["id", "stageId"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        stageProgress: {
          type: "object",
          properties: {
            id: { type: "integer" },
            name: { type: "string" },
            description: { type: "string" },
            stageType: { type: "string" },
            status: { type: "string" },
            startedAt: { type: "string", format: "date-time", nullable: true },
            completedAt: {
              type: "string",
              format: "date-time",
              nullable: true,
            },
            stageScore: { type: "number", nullable: true },
            attempts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  status: { type: "string" },
                  queueId: { type: "integer", nullable: true },
                  startedAt: {
                    type: "string",
                    format: "date-time",
                    nullable: true,
                  },
                  timeSpentSeconds: { type: "number", nullable: true },
                  attemptScore: { type: "number", nullable: true },
                  summaryFeedback: { type: "string", nullable: true },
                  feedbackVisibility: { type: "string", nullable: true },
                  completedAt: {
                    type: "string",
                    format: "date-time",
                    nullable: true,
                  },
                  processedData: { type: "object", nullable: true },
                },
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
};

export const advanceCandidateSchema = {
  tags: ["candidates", "hiring-flow"],
  summary: "Advance candidate through hiring flow",
  description:
    "Advance a candidate to the next level or stage in the hiring flow. Handles all progression logic.",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    properties: {
      candidateId: {
        type: "integer",
        description: "JobUser ID of the candidate",
      },
    },
    required: ["candidateId"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        progress: { type: ["object", "null"] },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

// Schema for updating candidate contact information (phone and email only)
export const updateCandidateContactSchema = {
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
      email: { 
        type: "string", 
        format: "email",
        description: "Candidate's email address"
      },
      phone: { 
        type: "string",
        pattern: "^[+]?[0-9\\s\\-\\(\\)]+$",
        description: "Candidate's phone number"
      },
    },
    additionalProperties: false, // Only allow email and phone fields
    minProperties: 1, // At least one field must be provided
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        email: { type: "string" },
        phone: { type: "string" },
        firstName: { type: "string" },
        lastName: { type: "string" },
        updatedAt: { type: "string", format: "date-time" },
        message: { type: "string" },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

// Schema for viewing candidate resume
export const viewCandidateResumeSchema = {
  description: "Get the resume URL for a candidate",
  tags: ["candidates"],
  summary: "View Candidate Resume",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    properties: {
      id: { 
        type: "integer",
        description: "Candidate ID"
      },
    },
    required: ["id"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        candidateId: { type: "integer" },
        candidateName: { type: "string" },
        resumeUrl: { type: "string" },
        attachmentName: { type: "string" },
        attachmentId: { type: "integer" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};
