const createJobSchema = {
  body: {
    type: "object",
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      location: { type: "string" },
      salaryMax: { type: "integer" },
      salaryMin: { type: "integer" },
      type: { type: "string" },
      skills: { type: "array", items: { type: "string" } },
      maxEducation: { type: "string" },
      joiningDate: { type: "string", format: "date" },
      expiryDate: { type: "string", format: "date" },
      totalOpening: { type: "integer" },
      jobType: { type: "string" },
      jobCategory: { type: "string" },
      jobIndustry: { type: "string" },
      jobLanguage: { type: "string", default: "English" },
      orgHiringFlowId: {
        oneOf: [{ type: "integer" }, { type: "null" }],
      },
      assessmentId: {
        oneOf: [{ type: "integer" }, { type: "null" }],
      },
      sourcingThreshold: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        default: 0,
      },
      screeningThreshold: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        default: 0,
      },
      assessmentThreshold: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        default: 0,
      },
      InterviewThreshold: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        default: 0,
      },
    },
    required: [
      "title",
      "description",
      "location",
      "salaryMax",
      "salaryMin",
      "skills",
      "maxEducation",
      "joiningDate",
      "expiryDate",
      "totalOpening",
      "jobType",
      "jobCategory",
      "jobIndustry",
    ],
  },
  response: {},
  description: "Create a new job posting with all required details",
  tags: ["jobs"],
  summary: "Create Job",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const getJobsSchema = {
  querystring: {
    type: "object",
    properties: {
      page: {
        type: "integer",
        minimum: 1,
        default: 1,
      },
      pageSize: {
        type: "integer",
        minimum: 1,
        maximum: 100,
        default: 10,
      },
      search: {
        type: "string",
        maxLength: 255,
      },
      status: {
        type: "string",
        enum: ["DRAFT", "PUBLISHED", "ARCHIVED", "CLOSED", "ALL"],
      },
      orgHiringFlowId: {
        type: "integer",
        minimum: 1,
      },
      location: {
        type: "string",
        maxLength: 255,
      },
      jobType: {
        type: "string",
        maxLength: 100,
      },
      jobCategory: {
        type: "string",
        maxLength: 100,
      },
      expiryDateFrom: {
        type: "string",
        format: "date-time",
        description: "Filter jobs with expiry date from this date (YYYY-MM-DD)",
      },
      expiryDateTo: {
        type: "string",
        format: "date-time",
        description:
          "Filter jobs with expiry date until this date (YYYY-MM-DD)",
      },
    },
    additionalProperties: false,
  },
  response: {
    200: {
      type: "object",
      properties: {
        jobs: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              title: { type: "string" },
              description: { type: "string" },
              location: { type: "string" },
              salaryMax: { type: "integer" },
              salaryMin: { type: "integer" },
              skills: { type: "array", items: { type: "string" } },
              maxEducation: { type: "string" },
              stage: { type: "string" },
              joiningDate: { type: "string", format: "date" },
              expiryDate: { type: "string", format: "date" },
              totalOpening: { type: "integer" },
              jobType: { type: "string" },
              jobCategory: { type: "string" },
              jobIndustry: { type: "string" },
              candidateCount: { type: "integer" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              assessmentId: { type: "integer", nullable: true },
              organizationId: { type: "integer" },
            },
          },
        },
        total: { type: "integer" },
        page: { type: "integer" },
        pageSize: { type: "integer" },
        totalPages: { type: "integer" },
      },
    },
  },
  description: "Get a paginated list of job postings",
  tags: ["jobs"],
  summary: "Get Jobs",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const getJobByIdSchema = {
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
        title: { type: "string" },
        description: { type: "string" },
        location: { type: "string" },
        salaryMax: { type: "integer" },
        salaryMin: { type: "integer" },
        type: { type: "string" },
        skills: { type: "array", items: { type: "string" } },
        maxEducation: { type: "string" },
        stage: { type: "string" },
        joiningDate: { type: "string", format: "date" },
        expiryDate: { type: "string", format: "date" },
        resumesId: { type: "integer", nullable: true },
        organizationId: { type: "integer" },
        closeReason: { type: "string", nullable: true },
        totalOpening: { type: "integer" },
        totalCount: { type: "integer" },
        totalProcessed: { type: "integer" },
        unprocessed: { type: "object" },
        aiOrder: { type: "object" },
        jobType: { type: "string" },
        jobCategory: { type: "string" },
        jobIndustry: { type: "string" },
        createdBy: { type: "integer" },
        orgHiringFlowId: { type: "integer", nullable: true },
      },
    },
  },
  description: "Get a single job posting by its ID",
  tags: ["jobs"],
  summary: "Get Job By ID",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const updateJobSchema = {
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
      title: { type: "string" },
      description: { type: "string" },
      location: { type: "string" },
      salaryMax: { type: "integer" },
      salaryMin: { type: "integer" },
      skills: { type: "array", items: { type: "string" } },
      maxEducation: { type: "string" },
      joiningDate: { type: "string", format: "date" },
      expiryDate: { type: "string", format: "date" },
      totalOpening: { type: "integer" },
      stage: {
        type: "string",
        enum: ["DRAFT", "PUBLISHED", "PAUSED", "CLOSED"],
      },
      jobType: { type: "string" },
      jobCategory: { type: "string" },
      jobIndustry: { type: "string" },
      assignedTo: { type: "integer", nullable: true },
      orgHiringFlowId: { type: "integer", nullable: true },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        title: { type: "string" },
        description: { type: "string" },
        location: { type: "string" },
        salaryMax: { type: "integer" },
        salaryMin: { type: "integer" },
        type: { type: "string" },
        skills: { type: "array", items: { type: "string" } },
        maxEducation: { type: "string" },
        stage: { type: "string" },
        joiningDate: { type: "string", format: "date" },
        expiryDate: { type: "string", format: "date" },
        resumesId: { type: "integer", nullable: true },
        organizationId: { type: "integer" },
        closeReason: { type: "string", nullable: true },
        totalOpening: { type: "integer" },
        totalCount: { type: "integer" },
        totalProcessed: { type: "integer" },
        unprocessed: { type: "object" },
        aiOrder: { type: "object" },
        jobType: { type: "string" },
        jobCategory: { type: "string" },
        jobIndustry: { type: "string" },
        createdBy: { type: "integer" },
      },
    },
  },
  description: "Update an existing job posting by its ID",
  tags: ["jobs"],
  summary: "Update Job",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const deleteJobSchema = {
  querystring: {
    type: "object",
    properties: {
      organizationId: { type: "integer" },
    },
    required: ["organizationId"],
  },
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
  },
  description: "Delete a job posting by its ID",
  tags: ["jobs"],
  summary: "Delete Job",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const generateJobDescriptionSchema = {
  body: {
    type: "object",
    properties: {
      title: { type: "string" },
      skills: { type: "string" },
      experience: { type: "string" },
      education: { type: "string" },
      industry: { type: "string" },
    },
    required: ["title"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        html: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Generate a job description in markdown format",
  tags: ["jobs"],
  summary: "Generate Job Description",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const generateJobDescriptionSchemaMarkdown = {
  description: "Generate job description in Markdown format",
  tags: ["jobs"],
  summary: "Generate Markdown Job Description",
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    required: ["title"],
    properties: {
      title: { type: "string" },
      skills: { type: "string" },
      experience: { type: "string" },
      education: { type: "string" },
      industry: { type: "string" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        markdown: { type: "string" },
      },
    },
  },
};

// Schema for closing a job
const closeJobSchema = {
  description: "Close a job and set its status to CLOSED",
  tags: ["jobs"],
  summary: "Close Job",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  body: {
    type: "object",
    required: ["closeReason"],
    properties: {
      closeReason: {
        type: "string",
        description: "Reason for closing the job",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
        job: {
          type: "object",
          properties: {
            id: { type: "integer" },
            title: { type: "string" },
            stage: { type: "string" },
            closeReason: { type: "string" },
            closedAt: { type: "string", format: "date-time" },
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
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Close a  job posting with ",
  tags: ["jobs"],
  summary: "Close Job",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

export {
  createJobSchema,
  getJobsSchema,
  getJobByIdSchema,
  updateJobSchema,
  deleteJobSchema,
  generateJobDescriptionSchema,
  generateJobDescriptionSchemaMarkdown,
  closeJobSchema,
};
