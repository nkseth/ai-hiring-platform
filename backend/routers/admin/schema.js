// Admin API schemas

// ===== JOB CATEGORIES =====
// Example for job categories schema update
const getJobCategoriesSchema = {
  querystring: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Filter by name (case insensitive)",
      },
      isActive: {
        type: "string",
        enum: ["true", "false"],
        description: "Filter by active status",
      },
      search: { type: "string", description: "Search across all text fields" },
      page: { type: "integer", default: 1, description: "Page number" },
      pageSize: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      sortBy: {
        type: "string",
        default: "name",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "asc",
        description: "Sort direction",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              isActive: { type: "boolean" },
            },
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
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Get all job categories with pagination",
  tags: ["admin"],
  summary: "Get Job Categories",
  security: [{ bearerAuth: [] }],
};

const createJobCategorySchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
    },
    required: ["name"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    400: {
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
  description: "Create a new job category",
  tags: ["admin"],
  summary: "Create Job Category",
  security: [{ bearerAuth: [] }],
};

const updateJobCategorySchema = {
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
      name: { type: "string" },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update a job category",
  tags: ["admin"],
  summary: "Update Job Category",
  security: [{ bearerAuth: [] }],
};

const deleteJobCategorySchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    204: {
      type: "null",
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Delete a job category",
  tags: ["admin"],
  summary: "Delete Job Category",
  security: [{ bearerAuth: [] }],
};

// ===== JOB INDUSTRY =====
// Update the getJobIndustriesSchema to include pagination
const getJobIndustriesSchema = {
  querystring: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Filter by name (case insensitive)",
      },
      isActive: {
        type: "string",
        enum: ["true", "false"],
        description: "Filter by active status",
      },
      search: { type: "string", description: "Search across all text fields" },
      page: { type: "integer", default: 1, description: "Page number" },
      pageSize: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      sortBy: {
        type: "string",
        default: "name",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "asc",
        description: "Sort direction",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              isActive: { type: "boolean" },
            },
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
        },
      },
    },
  },
  description: "Get all job industries with pagination",
  tags: ["admin"],
  summary: "Get Job Industries",
  security: [{ bearerAuth: [] }],
};

const createJobIndustrySchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
    },
    required: ["name"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    400: {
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
  description: "Create a new job industry",
  tags: ["admin"],
  summary: "Create Job Industry",
  security: [{ bearerAuth: [] }],
};

const updateJobIndustrySchema = {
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
      name: { type: "string" },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update a job industry",
  tags: ["admin"],
  summary: "Update Job Industry",
  security: [{ bearerAuth: [] }],
};

const deleteJobIndustrySchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    204: {
      type: "null",
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Delete a job industry",
  tags: ["admin"],
  summary: "Delete Job Industry",
  security: [{ bearerAuth: [] }],
};

// ===== MAX EDUCATION =====
const getMaxEducationsSchema = {
  querystring: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Filter by name (case insensitive)",
      },
      isActive: {
        type: "string",
        enum: ["true", "false"],
        description: "Filter by active status",
      },
      search: { type: "string", description: "Search across all text fields" },
      page: { type: "integer", default: 1, description: "Page number" },
      pageSize: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      sortBy: {
        type: "string",
        default: "name",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "asc",
        description: "Sort direction",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              isActive: { type: "boolean" },
            },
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
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Get all max education options",
  tags: ["admin"],
  summary: "Get Max Education Options",
  security: [{ bearerAuth: [] }],
};

const createMaxEducationSchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
    },
    required: ["name"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    400: {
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
  description: "Create a new max education option",
  tags: ["admin"],
  summary: "Create Max Education Option",
  security: [{ bearerAuth: [] }],
};

const updateMaxEducationSchema = {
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
      name: { type: "string" },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update a max education option",
  tags: ["admin"],
  summary: "Update Max Education Option",
  security: [{ bearerAuth: [] }],
};

const deleteMaxEducationSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    204: {
      type: "null",
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Delete a max education option",
  tags: ["admin"],
  summary: "Delete Max Education Option",
  security: [{ bearerAuth: [] }],
};

// ===== JOB TYPES =====
const getJobTypesSchema = {
  querystring: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Filter by name (case insensitive)",
      },
      isActive: {
        type: "string",
        enum: ["true", "false"],
        description: "Filter by active status",
      },
      search: { type: "string", description: "Search across all text fields" },
      page: { type: "integer", default: 1, description: "Page number" },
      pageSize: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      sortBy: {
        type: "string",
        default: "name",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "asc",
        description: "Sort direction",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              isActive: { type: "boolean" },
            },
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
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Get all job types",
  tags: ["admin"],
  summary: "Get Job Types",
  security: [{ bearerAuth: [] }],
};

const createJobTypeSchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
    },
    required: ["name"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    400: {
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
  description: "Create a new job type",
  tags: ["admin"],
  summary: "Create Job Type",
  security: [{ bearerAuth: [] }],
};

const updateJobTypeSchema = {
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
      name: { type: "string" },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update a job type",
  tags: ["admin"],
  summary: "Update Job Type",
  security: [{ bearerAuth: [] }],
};

const deleteJobTypeSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    204: {
      type: "null",
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Delete a job type",
  tags: ["admin"],
  summary: "Delete Job Type",
  security: [{ bearerAuth: [] }],
};

// ===== ORGANIZATION TYPES =====
const getOrganizationTypesSchema = {
  querystring: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Filter by name (case insensitive)",
      },
      isActive: {
        type: "string",
        enum: ["true", "false"],
        description: "Filter by active status",
      },
      search: { type: "string", description: "Search across all text fields" },
      page: { type: "integer", default: 1, description: "Page number" },
      pageSize: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      sortBy: {
        type: "string",
        default: "name",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "asc",
        description: "Sort direction",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              isActive: { type: "boolean" },
            },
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
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Get all organization types",
  tags: ["admin"],
  summary: "Get Organization Types",
  security: [{ bearerAuth: [] }],
};

const createOrganizationTypeSchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
    },
    required: ["name"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    400: {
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
  description: "Create a new organization type",
  tags: ["admin"],
  summary: "Create Organization Type",
  security: [{ bearerAuth: [] }],
};

const updateOrganizationTypeSchema = {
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
      name: { type: "string" },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update an organization type",
  tags: ["admin"],
  summary: "Update Organization Type",
  security: [{ bearerAuth: [] }],
};

const deleteOrganizationTypeSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    204: {
      type: "null",
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Delete an organization type",
  tags: ["admin"],
  summary: "Delete Organization Type",
  security: [{ bearerAuth: [] }],
};

// ===== CURRENCY RATES =====
const getCurrencyRatesSchema = {
  querystring: {
    type: "object",
    properties: {
      currency: {
        type: "string",
        description: "Filter by currency code (case insensitive)",
      },
      isActive: {
        type: "string",
        enum: ["true", "false"],
        description: "Filter by active status",
      },
      search: { type: "string", description: "Search across all text fields" },
      page: { type: "integer", default: 1, description: "Page number" },
      pageSize: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      sortBy: {
        type: "string",
        default: "currency",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "asc",
        description: "Sort direction",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              currenyId: { type: "integer" },
              currency: { type: "string" },
              credits: { type: "number" },
              isActive: { type: "boolean" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
            },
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
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Get all currency rates with pagination and search",
  tags: ["admin"],
  summary: "Get Currency Rates",
  security: [{ bearerAuth: [] }],
};

const createCurrencyRateSchema = {
  body: {
    type: "object",
    properties: {
      currency: { type: "string" },
      credits: { type: "number" },
    },
    required: ["currency", "credits"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        currenyId: { type: "integer" },
        currency: { type: "string" },
        credits: { type: "number" },
        isActive: { type: "boolean" },
      },
    },
    400: {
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
  description: "Create a new currency rate",
  tags: ["admin"],
  summary: "Create Currency Rate",
  security: [{ bearerAuth: [] }],
};

const updateCurrencyRateSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "string" },
    },
    required: ["id"],
  },
  body: {
    type: "object",
    properties: {
      currency: { type: "string" },
      credits: { type: "number" },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        currenyId: { type: "integer" },
        currency: { type: "string" },
        credits: { type: "number" },
        isActive: { type: "boolean" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update a currency rate",
  tags: ["admin"],
  summary: "Update Currency Rate",
  security: [{ bearerAuth: [] }],
};

const deleteCurrencyRateSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "string" },
    },
    required: ["id"],
  },
  response: {
    204: {
      type: "null",
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Delete a currency rate",
  tags: ["admin"],
  summary: "Delete Currency Rate",
  security: [{ bearerAuth: [] }],
};

// ===== JOB ROLES =====
const getJobRolesListSchema = {
  querystring: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Filter by name (case insensitive)",
      },
      isActive: {
        type: "string",
        enum: ["true", "false"],
        description: "Filter by active status",
      },
      search: { type: "string", description: "Search across all text fields" },
      page: { type: "integer", default: 1, description: "Page number" },
      pageSize: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      sortBy: {
        type: "string",
        default: "name",
        description: "Field to sort by",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "asc",
        description: "Sort direction",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              isActive: { type: "boolean" },
            },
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
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Get all job roles",
  tags: ["admin"],
  summary: "Get Job Roles",
  security: [{ bearerAuth: [] }],
};

const createJobRoleItemSchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
    },
    required: ["name"],
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    400: {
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
  description: "Create a new job role",
  tags: ["admin"],
  summary: "Create Job Role",
  security: [{ bearerAuth: [] }],
};

const updateJobRoleItemSchema = {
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
      name: { type: "string" },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        isActive: { type: "boolean" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Update a job role",
  tags: ["admin"],
  summary: "Update Job Role",
  security: [{ bearerAuth: [] }],
};

const deleteJobRoleItemSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  response: {
    204: {
      type: "null",
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Delete a job role",
  tags: ["admin"],
  summary: "Delete Job Role",
  security: [{ bearerAuth: [] }],
};

// Export all schemas
export {
  // Job Categories
  getJobCategoriesSchema,
  createJobCategorySchema,
  updateJobCategorySchema,
  deleteJobCategorySchema,

  // Job Industry
  getJobIndustriesSchema,
  createJobIndustrySchema,
  updateJobIndustrySchema,
  deleteJobIndustrySchema,

  // Max Education
  getMaxEducationsSchema,
  createMaxEducationSchema,
  updateMaxEducationSchema,
  deleteMaxEducationSchema,

  // Job Type
  getJobTypesSchema,
  createJobTypeSchema,
  updateJobTypeSchema,
  deleteJobTypeSchema,

  // Organization Type
  getOrganizationTypesSchema,
  createOrganizationTypeSchema,
  updateOrganizationTypeSchema,
  deleteOrganizationTypeSchema,

  // Currency Rates
  getCurrencyRatesSchema,
  createCurrencyRateSchema,
  updateCurrencyRateSchema,
  deleteCurrencyRateSchema,

  // Job Roles
  getJobRolesListSchema,
  createJobRoleItemSchema,
  updateJobRoleItemSchema,
  deleteJobRoleItemSchema,
};

export const getCountriesSchema = {
  querystring: {
    type: "object",
    properties: {
      country: { type: "string" },
      isActive: { type: "string", enum: ["true", "false"] },
      page: { type: "string", pattern: "^[1-9]\\d*$" },
      pageSize: { type: "string", pattern: "^[1-9]\\d*$" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              country: { type: "string" },
              countryCode: { type: "string" },
              documents: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    country: { type: "string" },
                    name: { type: "string" },
                    description: { type: ["string", "null"] },
                    allowedFormats: {
                      type: "array",
                      items: { type: "string" },
                    },
                    isRequired: { type: "boolean" },
                    displayOrder: { type: "integer" },
                    isActive: { type: "boolean" },
                    createdAt: { type: "string", format: "date-time" },
                    updatedAt: { type: "string", format: "date-time" },
                    creator: {
                      type: "object",
                      properties: {
                        firstName: { type: "string" },
                        lastName: { type: "string" },
                        email: { type: "string" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        totalDocuments: { type: "integer" },
        pagination: {
          type: "object",
          properties: {
            page: { type: "integer" },
            pageSize: { type: "integer" },
            totalPages: { type: "integer" },
          },
        },
      },
    },
  },
  description: "Get all countries with their required documents",
  tags: ["country-documents"],
  summary: "List Countries and Required Documents",
  security: [{ bearerAuth: [] }],
};

export const getCountryDocumentsSchema = {
  params: {
    type: "object",
    required: ["countryCode"],
    properties: {
      countryCode: { type: "string", minLength: 2, maxLength: 5 },
    },
  },
  querystring: {
    type: "object",
    properties: {
      isActive: { type: "string", enum: ["true", "false"] },
      isRequired: { type: "string", enum: ["true", "false"] },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        countryCode: { type: "string" },
        documents: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              country: { type: "string" },
              countryCode: { type: "string" },
              name: { type: "string" },
              description: { type: ["string", "null"] },
              allowedFormats: {
                type: "array",
                items: { type: "string" },
              },
              isRequired: { type: "boolean" },
              displayOrder: { type: "integer" },
              isActive: { type: "boolean" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              creator: {
                type: "object",
                properties: {
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  email: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
  },
  description: "Get required documents for a specific country",
  tags: ["country-documents"],
  summary: "Get Country Required Documents",
  security: [{ bearerAuth: [] }],
};

export const createCountryDocumentSchema = {
  params: {
    type: "object",
    required: ["countryCode"],
    properties: {
      countryCode: { type: "string", minLength: 2, maxLength: 5 },
    },
  },
  body: {
    type: "object",
    required: ["country", "name", "allowedFormats"],
    properties: {
      country: {
        type: "string",
        minLength: 1,
        maxLength: 100,
        description: "Country name (e.g., 'India', 'United States')",
      },
      name: {
        type: "string",
        minLength: 1,
        maxLength: 255,
        description: "Document name (e.g., 'PAN Card', 'GST Certificate')",
      },
      description: {
        type: "string",
        maxLength: 1000,
        description: "Optional description of the document",
      },
      allowedFormats: {
        type: "array",
        items: {
          type: "string",
          enum: ["jpg", "jpeg", "png", "pdf", "doc", "docx"],
        },
        minItems: 1,
        description: "Allowed file formats for this document",
      },
      isRequired: {
        type: "boolean",
        default: true,
        description: "Whether this document is mandatory for verification",
      },
      displayOrder: {
        type: "integer",
        minimum: 0,
        default: 0,
        description: "Display order in UI (lower numbers appear first)",
      },
    },
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "integer" },
        country: { type: "string" },
        countryCode: { type: "string" },
        name: { type: "string" },
        description: { type: ["string", "null"] },
        allowedFormats: { type: "array", items: { type: "string" } },
        isRequired: { type: "boolean" },
        displayOrder: { type: "integer" },
        isActive: { type: "boolean" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
        creator: {
          type: "object",
          properties: {
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" },
          },
        },
      },
    },
  },
  description: "Create a new required document for a country",
  tags: ["admin", "country-documents"],
  summary: "Create Required Document",
  security: [{ bearerAuth: [] }],
};

export const updateCountryDocumentSchema = {
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", pattern: "^[1-9]\\d*$" },
    },
  },
  body: {
    type: "object",
    properties: {
      country: {
        type: "string",
        minLength: 1,
        maxLength: 100,
        description: "Country name",
      },
      countryCode: {
        type: "string",
        minLength: 2,
        maxLength: 5,
        description: "Country code (will be converted to uppercase)",
      },
      name: {
        type: "string",
        minLength: 1,
        maxLength: 255,
      },
      description: {
        type: "string",
        maxLength: 1000,
      },
      allowedFormats: {
        type: "array",
        items: {
          type: "string",
          enum: ["jpg", "jpeg", "png", "pdf", "doc", "docx"],
        },
        minItems: 1,
      },
      isRequired: { type: "boolean" },
      displayOrder: {
        type: "integer",
        minimum: 0,
      },
      isActive: { type: "boolean" },
    },
    minProperties: 1,
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        country: { type: "string" },
        countryCode: { type: "string" },
        name: { type: "string" },
        description: { type: ["string", "null"] },
        allowedFormats: { type: "array", items: { type: "string" } },
        isRequired: { type: "boolean" },
        displayOrder: { type: "integer" },
        isActive: { type: "boolean" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
        creator: {
          type: "object",
          properties: {
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" },
          },
        },
      },
    },
  },
  description: "Update a required document",
  tags: ["admin", "country-documents"],
  summary: "Update Required Document",
  security: [{ bearerAuth: [] }],
};
export const deleteCountryDocumentSchema = {
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", pattern: "^[1-9]\\d*$" },
    },
  },
  response: {
    204: {
      type: "null",
      description: "Document deleted successfully",
    },
  },
  description: "Delete a required document",
  tags: ["admin", "country-documents"],
  summary: "Delete Required Document",
  security: [{ bearerAuth: [] }],
};
