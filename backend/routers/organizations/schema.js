const createOrganizationSchema = {
  body: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      email: { type: 'string' },
      domain: { type: 'string' },
      category: { type: 'string' },
      industry: { type: 'string' },
      timezone: { type: 'string' } // Optional timezone field
    },
    required: [
      'name', 'email', 'domain', 'category', 'industry'
    ]
  },
  response: {
    201: {
      type: 'object',
      properties: {
            id: { type: 'integer' },
            orgId: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string' },
            domain: { type: 'string' },
            uniqueId: { type: 'string' },
            category: { type: 'string' },
            industry: { type: 'string' },
            maintainerId: { type: 'integer' },
            documentsId: { type: 'integer' },
            verified: { type: 'boolean' },
            createdBy: { type: 'integer' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
        }
    }
  },
  description: 'Create a new organization',
  tags: ['organizations'],
  summary: 'Create Organization',
  security: [{ bearerAuth: [] }]
};

const getOrganizationsSchema = {
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1, description: 'Page number' },
      pageSize: { type: 'integer', default: 10, description: 'Number of items per page' },
      search: { type: 'string', description: 'Search across organization name, email, and domain' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        organizations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              orgId: { type: 'string' },
              name: { type: 'string' },
              email: { type: 'string' },
              domain: { type: 'string' },
              uniqueId: { type: 'string' },
              category: { type: 'string' },
              industry: { type: 'string' },
              maintainerId: { type: 'integer' },
              documentsId: { type: 'integer' },
              verified: { type: 'boolean' },
              createdBy: { type: 'integer' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' }
            }
          }
        },
        total: { type: 'integer' },
        page: { type: 'integer' },
        pageSize: { type: 'integer' },
        totalPages: { type: 'integer' }
      }
    }
  },
  description: 'Get a paginated list of organizations',
  tags: ['organizations'],
  summary: 'Get Organizations',
  security: [{ bearerAuth: [] }]
};

const getOrganizationByIdSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' }
    },
    required: ['id']
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        orgId: { type: 'string' },
        name: { type: 'string' },
        email: { type: 'string' },
        domain: { type: 'string' },
        uniqueId: { type: 'string' },
        category: { type: 'string' },
        industry: { type: 'string' },
        maintainerId: { type: 'integer' },
        logo: { type: 'string' },
        documentsId: { type: 'integer' },
        verified: { type: 'boolean' },
        createdBy: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  },
  description: 'Get a single organization by its ID',
  tags: ['organizations'],
  summary: 'Get Organization By ID',
  security: [{ bearerAuth: [] }]
};

const updateOrganizationSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' }
    },
    required: ['id']
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      email: { type: 'string' },
      domain: { type: 'string' },
      uniqueId: { type: 'string' },
      category: { type: 'string' },
      industry: { type: 'string' },
      maintainerId: { type: 'integer' },
      documentsId: { type: 'integer' },
      verified: { type: 'boolean' },
      createdBy: { type: 'integer' },
      timezone: { 
        type: 'string',
        description: 'IANA timezone identifier (e.g., Asia/Kolkata, America/New_York)'
      },
      businessHours: {
        type: 'object',
        description: 'Business hours configuration for the organization',
        properties: {
          startHour: { type: 'integer', minimum: 0, maximum: 23 },
          endHour: { type: 'integer', minimum: 0, maximum: 23 },
          workingDays: {
            type: 'array',
            items: { type: 'integer', minimum: 0, maximum: 6 },
            minItems: 1,
            maxItems: 7
          },
          holidays: {
            type: 'array',
            items: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' }
          },
          customSchedule: {
            type: 'object',
            patternProperties: {
              '^[0-6]$': {
                type: 'object',
                properties: {
                  startHour: { type: 'integer', minimum: 0, maximum: 23 },
                  endHour: { type: 'integer', minimum: 0, maximum: 23 }
                }
              }
            }
          }
        }
      },
      countryCode: {
        type: 'string',
        pattern: '^[A-Z]{2}$',
        description: 'ISO 3166-1 alpha-2 country code'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        orgId: { type: 'string' },
        name: { type: 'string' },
        email: { type: 'string' },
        domain: { type: 'string' },
        uniqueId: { type: 'string' },
        category: { type: 'string' },
        industry: { type: 'string' },
        maintainerId: { type: 'integer' },
        documentsId: { type: 'integer' },
        verified: { type: 'boolean' },
        createdBy: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  },
  description: 'Update an organization by its ID',
  tags: ['organizations'],
  summary: 'Update Organization',
  security: [{ bearerAuth: [] }]
};

const deleteOrganizationSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' }
    },
    required: ['id']
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' }
      }
    }
  },
  description: 'Delete an organization by its ID',
  tags: ['organizations'],
  summary: 'Delete Organization',
  security: [{ bearerAuth: [] }]
};


const getOrganizationOptionsSchema = {
  description: 'Get organization options with search',
  tags: ['organizations'],
  summary: 'Get organization options',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      search: { type: 'string' }
    }
  },
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          name: { type: 'string' },
          email: { type: 'string' }
        }
      }
    }
  }
};

const uploadLogoSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' }
    },
    required: ['id']
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            logo: { type: 'string' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  },
  description: 'Upload organization logo',
  tags: ['organizations'],
  summary: 'Upload Organization Logo',
  security: [{ bearerAuth: [] }]
};

// Don't forget to add this to your exports
export {
  createOrganizationSchema,
 
  getOrganizationsSchema,
  getOrganizationByIdSchema,
  updateOrganizationSchema,
  deleteOrganizationSchema,
  getOrganizationOptionsSchema,
  uploadLogoSchema
 // Add this to the exports
};

