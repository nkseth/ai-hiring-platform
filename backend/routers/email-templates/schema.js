'use strict';

// ─── Org-Scoped Template Schemas ────────────────────────────────────────────

const getEmailTemplatesSchema = {
  querystring: {
    type: 'object',
    properties: {
      search: { type: 'string', description: 'Search in template name or subject' },
      category: { type: 'string', description: 'Filter by category' },
      emailType: { type: 'string', description: 'Filter by email type' },
      includeGlobal: { type: 'boolean', default: false, description: 'Include global templates in results' },
      page: { type: 'integer', default: 1, description: 'Page number' },
      pageSize: { type: 'integer', default: 10, description: 'Items per page' },
      sortBy: {
        type: 'string',
        enum: ['id', 'createdAt', 'updatedAt', 'name'],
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
              name: { type: 'string' },
              subject: { type: 'string' },
              htmlContent: { type: 'string' },
              textContent: { type: 'string' },
              allowedVars: { type: 'array', items: { type: 'string' } },
              category: { type: 'string' },
              emailType: { type: 'string' },
              isGlobal: { type: 'boolean' },
              isDefault: { type: 'boolean' },
              organizationId: { type: 'integer' },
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
  description: 'Get email templates for the current organization',
  tags: ['email-templates'],
  summary: 'List Email Templates',
  security: [{ bearerAuth: [] }]
};

const getEmailTemplateByIdSchema = {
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
        name: { type: 'string' },
        subject: { type: 'string' },
        htmlContent: { type: 'string' },
        textContent: { type: 'string' },
        allowedVars: { type: 'array', items: { type: 'string' } },
        category: { type: 'string' },
        emailType: { type: 'string' },
        isGlobal: { type: 'boolean' },
        isDefault: { type: 'boolean' },
        organizationId: { type: 'integer' },
        createdBy: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  },
  description: 'Get email template by ID',
  tags: ['email-templates'],
  summary: 'Get Email Template',
  security: [{ bearerAuth: [] }]
};

const createEmailTemplateSchema = {
  body: {
    type: 'object',
    required: ['name', 'subject', 'htmlContent'],
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      subject: { type: 'string', minLength: 1, maxLength: 500 },
      htmlContent: { type: 'string', minLength: 1, maxLength: 500000 },
      textContent: { type: 'string' },
      allowedVars: { type: 'array', items: { type: 'string' } },
      category: { type: 'string', maxLength: 100 },
      emailType: { type: 'string', maxLength: 100 }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        name: { type: 'string' },
        subject: { type: 'string' },
        htmlContent: { type: 'string' },
        textContent: { type: 'string' },
        allowedVars: { type: 'array', items: { type: 'string' } },
        category: { type: 'string' },
        emailType: { type: 'string' },
        isGlobal: { type: 'boolean' },
        isDefault: { type: 'boolean' },
        organizationId: { type: 'integer' },
        createdBy: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  },
  description: 'Create a new email template for the current organization',
  tags: ['email-templates'],
  summary: 'Create Email Template',
  security: [{ bearerAuth: [] }]
};

const updateEmailTemplateSchema = {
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
      name: { type: 'string', minLength: 1, maxLength: 255 },
      subject: { type: 'string', minLength: 1, maxLength: 500 },
      htmlContent: { type: 'string', minLength: 1, maxLength: 500000 },
      textContent: { type: 'string' },
      allowedVars: { type: 'array', items: { type: 'string' } },
      category: { type: 'string', maxLength: 100 },
      emailType: { type: 'string', maxLength: 100 }
    }
  },
  description: 'Update an email template',
  tags: ['email-templates'],
  summary: 'Update Email Template',
  security: [{ bearerAuth: [] }]
};

const deleteEmailTemplateSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' }
    },
    required: ['id']
  },
  response: {
    204: { type: 'null' }
  },
  description: 'Delete an email template',
  tags: ['email-templates'],
  summary: 'Delete Email Template',
  security: [{ bearerAuth: [] }]
};

const sendTemplatedEmailSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' }
    },
    required: ['id']
  },
  body: {
    type: 'object',
    required: ['to'],
    properties: {
      to: { type: 'string', format: 'email' },
      variables: {
        type: 'object',
        description: 'Key-value pairs for template variables'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' }
      }
    }
  },
  description: 'Send an email using a template',
  tags: ['email-templates'],
  summary: 'Send Templated Email',
  security: [{ bearerAuth: [] }]
};

const previewTemplateSchema = {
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
      variables: {
        type: 'object',
        description: 'Key-value pairs for template variables'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        htmlContent: { type: 'string' },
        textContent: { type: 'string' }
      }
    }
  },
  description: 'Preview a template with variables',
  tags: ['email-templates'],
  summary: 'Preview Template',
  security: [{ bearerAuth: [] }]
};

// ─── Admin / Global Template Schemas ────────────────────────────────────────

const getGlobalEmailTemplatesSchema = {
  querystring: {
    type: 'object',
    properties: {
      search: { type: 'string', description: 'Search in template name or subject' },
      category: { type: 'string', description: 'Filter by category' },
      page: { type: 'integer', default: 1, description: 'Page number' },
      pageSize: { type: 'integer', default: 10, description: 'Number of items per page' },
      sortBy: {
        type: 'string',
        enum: ['id', 'createdAt', 'updatedAt', 'name'],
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
              name: { type: 'string' },
              subject: { type: 'string' },
              htmlContent: { type: 'string' },
              textContent: { type: 'string' },
              allowedVars: { type: 'array', items: { type: 'string' } },
              category: { type: 'string' },
              emailType: { type: 'string' },
              isGlobal: { type: 'boolean' },
              isDefault: { type: 'boolean' },
              organizationId: { type: 'null' },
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
  description: 'Get all global email templates with pagination and filtering',
  tags: ['admin-email-templates'],
  summary: 'Get Global Email Templates',
  security: [{ bearerAuth: [] }]
};

const getGlobalEmailTemplateByIdSchema = {
  params: {
    type: 'object',
    properties: { id: { type: 'integer' } },
    required: ['id']
  },
  description: 'Get global email template by ID',
  tags: ['admin-email-templates'],
  summary: 'Get Global Email Template by ID',
  security: [{ bearerAuth: [] }]
};

const createGlobalEmailTemplateSchema = {
  body: {
    type: 'object',
    required: ['name', 'subject', 'htmlContent'],
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      subject: { type: 'string', minLength: 1, maxLength: 500 },
      htmlContent: { type: 'string', minLength: 1, maxLength: 500000 },
      textContent: { type: 'string' },
      allowedVars: { type: 'array', items: { type: 'string' } },
      category: { type: 'string', maxLength: 100 },
      emailType: { type: 'string', maxLength: 100 }
    }
  },
  description: 'Create a new global email template',
  tags: ['admin-email-templates'],
  summary: 'Create Global Email Template',
  security: [{ bearerAuth: [] }]
};

const updateGlobalEmailTemplateSchema = {
  params: {
    type: 'object',
    properties: { id: { type: 'integer' } },
    required: ['id']
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      subject: { type: 'string', minLength: 1, maxLength: 500 },
      htmlContent: { type: 'string', minLength: 1, maxLength: 500000 },
      textContent: { type: 'string' },
      allowedVars: { type: 'array', items: { type: 'string' } },
      category: { type: 'string', maxLength: 100 },
      emailType: { type: 'string', maxLength: 100 }
    }
  },
  description: 'Update a global email template',
  tags: ['admin-email-templates'],
  summary: 'Update Global Email Template',
  security: [{ bearerAuth: [] }]
};

const deleteGlobalEmailTemplateSchema = {
  params: {
    type: 'object',
    properties: { id: { type: 'integer' } },
    required: ['id']
  },
  response: { 204: { type: 'null' } },
  description: 'Delete a global email template',
  tags: ['admin-email-templates'],
  summary: 'Delete Global Email Template',
  security: [{ bearerAuth: [] }]
};

const previewGlobalTemplateSchema = {
  params: {
    type: 'object',
    properties: { id: { type: 'integer' } },
    required: ['id']
  },
  body: {
    type: 'object',
    properties: {
      variables: {
        type: 'object',
        description: 'Key-value pairs for template variables'
      }
    }
  },
  description: 'Preview a global template with variables',
  tags: ['admin-email-templates'],
  summary: 'Preview Global Template',
  security: [{ bearerAuth: [] }]
};

// ─── Email Settings & Categories Schemas ────────────────────────────────────

const getEmailSettingsSchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        enabledCategories: { type: 'array', items: { type: 'string' } },
        alwaysEnabledCategories: { type: 'array', items: { type: 'string' } },
        disabledEmailTypes: { type: 'array', items: { type: 'string' } }
      }
    }
  },
  description: 'Get email category settings for the current organization',
  tags: ['email-templates'],
  summary: 'Get Email Settings',
  security: [{ bearerAuth: [] }]
};

const updateEmailSettingsSchema = {
  body: {
    type: 'object',
    required: ['enabledCategories'],
    properties: {
      enabledCategories: {
        type: 'array',
        items: { type: 'string' },
        description: 'Array of category keys to enable'
      },
      disabledEmailTypes: {
        type: 'array',
        items: { type: 'string' },
        description: 'Array of specific email type keys to disable'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        enabledCategories: { type: 'array', items: { type: 'string' } },
        alwaysEnabledCategories: { type: 'array', items: { type: 'string' } },
        disabledEmailTypes: { type: 'array', items: { type: 'string' } }
      }
    }
  },
  description: 'Update email category settings for the current organization',
  tags: ['email-templates'],
  summary: 'Update Email Settings',
  security: [{ bearerAuth: [] }]
};

const getEmailCategoriesSchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        categories: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              key: { type: 'string' },
              label: { type: 'string' },
              description: { type: 'string' },
              emailTypes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    key: { type: 'string' },
                    label: { type: 'string' }
                  }
                }
              },
              variables: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    variable: { type: 'string' },
                    description: { type: 'string' }
                  }
                }
              },
              alwaysEnabled: { type: 'boolean' }
            }
          }
        }
      }
    }
  },
  description: 'Get all email categories with metadata, variables, and email types',
  tags: ['email-templates'],
  summary: 'Get Email Categories',
  security: [{ bearerAuth: [] }]
};

export {
  getEmailTemplatesSchema,
  getEmailTemplateByIdSchema,
  createEmailTemplateSchema,
  updateEmailTemplateSchema,
  deleteEmailTemplateSchema,
  sendTemplatedEmailSchema,
  previewTemplateSchema,
  getGlobalEmailTemplatesSchema,
  getGlobalEmailTemplateByIdSchema,
  createGlobalEmailTemplateSchema,
  updateGlobalEmailTemplateSchema,
  deleteGlobalEmailTemplateSchema,
  previewGlobalTemplateSchema,
  getEmailSettingsSchema,
  updateEmailSettingsSchema,
  getEmailCategoriesSchema
};
