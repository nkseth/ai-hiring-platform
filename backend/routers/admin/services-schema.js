// Validation schemas for admin services operations

export const getServicesSchema = {
  tags: ["Admin Services"],
  summary: "Get all available services",
  description: "Retrieve a comprehensive list of all available services that can be assigned to billing plans, with optional filtering and usage statistics",
  security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    properties: {
      category: {
        type: "string",
        enum: ["CORE", "AI", "VERIFICATION", "ASSESSMENT", "COMMUNICATION"],
        description: "Filter services by category",
      },
      includeUsage: {
        type: "boolean",
        default: false,
        description: "Include usage statistics for each service",
      },
      isActive: {
        type: "boolean",
        description: "Filter by active/inactive status",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean", const: true },
        data: {
          type: "object",
          properties: {
            services: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: {
                    type: "string",
                    enum: [
                      "RESUME_PARSING",
                      "JOB_POSTING", 
                      "INTERVIEW_SCHEDULING",
                      "OFFER_MANAGEMENT",
                      "AI_MATCHING",
                      "SCREENING",
                      "AI_SCREENING",
                      "BACKGROUND_CHECK",
                      "SKILL_ASSESSMENT",
                      "VIDEO_INTERVIEW",
                      "DOCUMENT_VERIFICATION",
                      "REFERENCE_CHECK"
                    ],
                    description: "Service name identifier"
                  },
                  displayName: { type: "string", description: "Human-readable service name" },
                  description: { type: "string", description: "Detailed service description" },
                  category: { type: "string", description: "Service category" },
                  isCore: { type: "boolean", description: "Whether this is a core service" },
                  isActive: { type: "boolean", description: "Whether this service is active" },
                  defaultCredits: { type: "integer", description: "Recommended default credits" },
                  unitCost: { type: "number", description: "Cost per credit/usage" },
                  features: {
                    type: "array",
                    items: { type: "string" },
                    description: "Key features of this service"
                  },
                  usage: {
                    type: "object",
                    properties: {
                      totalPlans: { type: "integer", description: "Number of plans using this service" },
                      totalCreditsAllocated: { type: "integer", description: "Total credits allocated across all plans" },
                      averageCreditsPerPlan: { type: "number", description: "Average credits per plan" },
                    },
                    description: "Usage statistics (only if includeUsage=true)"
                  }
                },
                required: ["name", "displayName", "description", "category", "isCore", "isActive", "defaultCredits"]
              }
            },
            categories: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  displayName: { type: "string" },
                  description: { type: "string" },
                  serviceCount: { type: "integer" }
                }
              }
            },
            totalServices: { type: "integer", description: "Total number of available services" },
            filteredCount: { type: "integer", description: "Number of services after filtering" }
          }
        }
      }
    },
    500: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
  },
};

export const getServiceByIdSchema = {
  tags: ["Admin Services"],
  summary: "Get service by ID",
  description: "Retrieve detailed information about a specific service",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    properties: {
      serviceId: {
        type: "string",
        enum: [
          "RESUME_PARSING",
          "JOB_POSTING", 
          "INTERVIEW_SCHEDULING",
          "OFFER_MANAGEMENT",
          "AI_MATCHING",
          "SCREENING",
          "AI_SCREENING",
          "BACKGROUND_CHECK",
          "SKILL_ASSESSMENT",
          "VIDEO_INTERVIEW",
          "DOCUMENT_VERIFICATION",
          "REFERENCE_CHECK"
        ],
        description: "Service identifier"
      }
    },
    required: ["serviceId"]
  },
  querystring: {
    type: "object",
    properties: {
      includeUsage: {
        type: "boolean",
        default: false,
        description: "Include usage statistics for the service",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean", const: true },
        data: {
          type: "object",
          properties: {
            name: { type: "string" },
            displayName: { type: "string" },
            description: { type: "string" },
            category: { type: "string" },
            isCore: { type: "boolean" },
            isActive: { type: "boolean" },
            defaultCredits: { type: "integer" },
            unitCost: { type: "number" },
            features: {
              type: "array",
              items: { type: "string" }
            },
            usage: {
              type: "object",
              properties: {
                totalPlans: { type: "integer" },
                totalCreditsAllocated: { type: "integer" },
                averageCreditsPerPlan: { type: "number" },
              }
            }
          },
          required: ["name", "displayName", "description", "category", "isCore", "isActive", "defaultCredits"]
        }
      }
    },
    404: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
  },
};

export const createServiceSchema = {
  tags: ["Admin Services"],
  summary: "Create a new service",
  description: "Create a new service for billing plans (future implementation)",
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    properties: {
      name: {
        type: "string",
        pattern: "^[A-Z_]+$",
        description: "Service name identifier (uppercase with underscores)"
      },
      displayName: {
        type: "string",
        minLength: 1,
        maxLength: 100,
        description: "Human-readable service name"
      },
      description: {
        type: "string",
        minLength: 1,
        maxLength: 500,
        description: "Detailed service description"
      },
      category: {
        type: "string",
        enum: ["CORE", "AI", "VERIFICATION", "ASSESSMENT", "COMMUNICATION"],
        description: "Service category"
      },
      isCore: {
        type: "boolean",
        description: "Whether this is a core service"
      },
      defaultCredits: {
        type: "integer",
        minimum: 1,
        description: "Recommended default credits"
      },
      unitCost: {
        type: "number",
        minimum: 0,
        description: "Cost per credit/usage"
      },
      features: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        description: "Key features of this service"
      }
    },
    required: ["name", "displayName", "description", "category", "isCore", "defaultCredits", "unitCost", "features"],
    additionalProperties: false
  },
  response: {
    201: {
      type: "object",
      properties: {
        success: { type: "boolean", const: true },
        message: { type: "string" },
        data: {
          type: "object",
          properties: {
            id: { type: "integer" },
            name: { type: "string" },
            displayName: { type: "string" }
          }
        }
      }
    },
    400: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
    501: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
  },
};

export const updateServiceSchema = {
  tags: ["Admin Services"],
  summary: "Update a service",
  description: "Update an existing service configuration (future implementation)",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    properties: {
      serviceId: {
        type: "string",
        description: "Service identifier"
      }
    },
    required: ["serviceId"]
  },
  body: {
    type: "object",
    properties: {
      displayName: {
        type: "string",
        minLength: 1,
        maxLength: 100,
        description: "Human-readable service name"
      },
      description: {
        type: "string",
        minLength: 1,
        maxLength: 500,
        description: "Detailed service description"
      },
      category: {
        type: "string",
        enum: ["CORE", "AI", "VERIFICATION", "ASSESSMENT", "COMMUNICATION"],
        description: "Service category"
      },
      isCore: {
        type: "boolean",
        description: "Whether this is a core service"
      },
      isActive: {
        type: "boolean",
        description: "Whether this service is active"
      },
      defaultCredits: {
        type: "integer",
        minimum: 1,
        description: "Recommended default credits"
      },
      unitCost: {
        type: "number",
        minimum: 0,
        description: "Cost per credit/usage"
      },
      features: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        description: "Key features of this service"
      }
    },
    additionalProperties: false
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean", const: true },
        message: { type: "string" },
        data: {
          type: "object",
          properties: {
            name: { type: "string" },
            displayName: { type: "string" }
          }
        }
      }
    },
    404: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
    501: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
  },
};

export const deleteServiceSchema = {
  tags: ["Admin Services"],
  summary: "Delete a service",
  description: "Soft delete a service (future implementation)",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    properties: {
      serviceId: {
        type: "string",
        description: "Service identifier"
      }
    },
    required: ["serviceId"]
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean", const: true },
        message: { type: "string" }
      }
    },
    404: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
    501: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        success: { type: "boolean", const: false },
        error: { type: "string" },
      },
    },
  },
};
