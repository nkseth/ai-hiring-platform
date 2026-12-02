// Template API schemas

// GET templates schema with pagination, filtering and sorting
const getTemplatesSchema = {
  querystring: {
    type: 'object',
    properties: {
      search: { type: 'string', description: 'Search in template content' },
      page: { type: 'integer', default: 1, description: 'Page number' },
      pageSize: { type: 'integer', default: 10, description: 'Number of items per page' },
      sortBy: {
        type: 'string',
        enum: ['id', 'createdAt', 'updatedAt'],
        default: 'createdAt',
        description: 'Field to sort by'
      },
      sortOrder: {
        type: 'string',
        enum: ['asc', 'desc'],
        default: 'desc',
        description: 'Sort direction'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              template: { type: 'string' },
              other: { type: 'string' },
              name: { type: 'string' },
              raw: { type: 'string', description: 'Raw template content' },
              createdBy: { type: 'integer' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' }
            }
          }
        },
        pagination: {
          type: 'object',
          properties: {
            total: { type: 'integer' },
            page: { type: 'integer' },
            pageSize: { type: 'integer' },
            totalPages: { type: 'integer' }
          }
        }
      }
    }
  },
  description: 'Get all job offer templates with pagination',
  tags: ['templates'],
  summary: 'Get Job Offer Templates',
  security: [{ bearerAuth: [] }]
};

// GET template by ID schema
const getTemplateByIdSchema = {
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
        template: { type: 'string' },
        raw: { type: 'string', description: 'Raw template content' },
        name: { type: 'string' },
        other: { type: 'string' },
        createdBy: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    },
    404: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  },
  description: 'Get a job offer template by ID',
  tags: ['templates'],
  summary: 'Get Job Offer Template by ID',
  security: [{ bearerAuth: [] }]
};

// CREATE template schema
const createTemplateSchema = {
  body: {
    type: 'object',
    properties: {
      template: { type: 'string' },
      other: { type: 'string' },
      raw: { type: 'string', description: 'Raw template content' },
      name: { type: 'string', description: 'Name of the template' }
    },
    required: ['template', 'name']
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        template: { type: 'string' },
        name: { type: 'string' },
        other: { type: 'string' },

        raw: { type: 'string', description: 'Raw template content' },
        createdBy: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  },
  description: 'Create a new job offer template',
  tags: ['templates'],
  summary: 'Create Job Offer Template',
  security: [{ bearerAuth: [] }]
};

// UPDATE template schema
const updateTemplateSchema = {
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
      template: { type: 'string' },
      other: { type: 'string' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        template: { type: 'string' },
        other: { type: 'string' },
        name: { type: 'string' },
        raw: { type: 'string', description: 'Raw template content' },
        createdBy: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    },
    404: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  },
  description: 'Update a job offer template',
  tags: ['templates'],
  summary: 'Update Job Offer Template',
  security: [{ bearerAuth: [] }]
};

// DELETE template schema
const deleteTemplateSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' }
    },
    required: ['id']
  },
  response: {
    204: {
      type: 'null'
    },
    404: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  },
  description: 'Delete a job offer template',
  tags: ['templates'],
  summary: 'Delete Job Offer Template',
  security: [{ bearerAuth: [] }]
};

const generateJobOfferTemplateSchema = {
  body: {
    type: 'object',
    properties: {
      variables: {
        type: 'array',
        default: [],
        items: {
          type: 'object',
          required: ['name', 'description'],
          properties: {
            name: { type: 'string' },
            description: { type: 'string' }
          }
        }
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        template: { type: 'string' }
      }
    }
  },
  description: 'Delete a job offer template',
  tags: ['templates'],
  summary: 'Delete Job Offer Template',
  security: [{ bearerAuth: [] }]
};

export {
  getTemplatesSchema,
  getTemplateByIdSchema,
  createTemplateSchema,
  updateTemplateSchema,
  deleteTemplateSchema,
  generateJobOfferTemplateSchema
};