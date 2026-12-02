const getMembersSchema = {
  querystring: {
    type: 'object',
    properties: {
      // Pagination
      page: { type: 'integer', minimum: 1, default: 1 },
      pageSize: { type: 'integer', minimum: 1, maximum: 100, default: 10 },

      // Search
      search: { type: 'string', default: '' },

      // Sorting
      sortBy: {
        type: 'string',
        enum: ['firstName', 'lastName', 'email', 'createdAt', 'permission'],
        default: 'createdAt'
      },
      sortOrder: {
        type: 'string',
        enum: ['asc', 'desc'],
        default: 'desc'
      },

      // Individual filter fields instead of filters object
      permission: { type: 'string', enum: ['true', 'false'] },
      role: { type: 'string', enum: ['member', 'maintainer', 'creator'] },
      createdAtFrom: { type: 'string', format: 'date-time' },
      createdAtTo: { type: 'string', format: 'date-time' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              userId: { type: 'integer' },
              user: {
                type: 'object',
                properties: {
                  id: { type: 'integer' },
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                  email: { type: 'string' },
                  rbacRole: {
                    type: 'object',
                    nullable: true,
                    properties: {
                      id: { type: 'integer', nullable: true },
                      name: { type: 'string' },
                    }
                  }
                }
              },
              permission: { type: 'boolean' },
              role: {
                type: 'object',
                properties: {
                  isMember: { type: 'boolean' },
                  isMaintainer: { type: 'boolean' },
                  isCreator: { type: 'boolean' }
                }
              },
              createdAt: { type: 'string' }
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
        },
        timestamp: { type: 'string' }
      }
    }
  },
  description: 'Get all members of an organization',
  tags: ['members'],
  summary: 'Get Organization Members',
  security: [{ bearerAuth: [] }]
};

const updateMemberPermissionSchema = {
  params: {
    type: 'object',
    properties: {
      userId: { type: 'integer' }
    },
    required: ['userId']
  },
  body: {
    type: 'object',
    properties: {
      permission: { type: 'boolean' }
    },
    required: ['permission']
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
            orgId: { type: 'integer' },
            userId: { type: 'integer' },
            permission: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'integer' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                email: { type: 'string' }
              }
            }
          }
        },
        timestamp: { type: 'string' }
      }
    }
  },
  description: 'Update member permission',
  tags: ['members'],
  summary: 'Update Member Permission',
  security: [{ bearerAuth: [] }]
};

const removeMemberSchema = {
  params: {
    type: 'object',
    properties: {
      userId: { type: 'integer' }
    },
    required: ['userId']
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        timestamp: { type: 'string' }
      }
    }
  },
  description: 'Remove member from organization',
  tags: ['members'],
  summary: 'Remove Organization Member',
  security: [{ bearerAuth: [] }]
};

const changeMaintainerSchema = {
  params: {
    type: 'object',
    properties: {
      userId: { type: 'string', pattern: '^[0-9]+$' }
    },
    required: ['userId']
  },
  description: 'Change the maintainer of an organization',
  tags: ['members'],
  summary: 'Change Organization Maintainer',
  security: [
    {
      bearerAuth: []
    }
  ],
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            organization: {
              type: 'object',
              properties: {
                id: { type: 'integer' },
                maintainerId: { type: 'integer' }
              }
            },
            newMaintainer: {
              type: 'object',
              properties: {
                id: { type: 'integer' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                email: { type: 'string' }
              }
            }
          }
        },
        timestamp: { type: 'string' }
      }
    },
    403: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' },
        code: { type: 'string' },
        timestamp: { type: 'string' }
      }
    },
    404: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' },
        code: { type: 'string' },
        timestamp: { type: 'string' }
      }
    },
    500: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' },
        code: { type: 'string' },
        timestamp: { type: 'string' }
      }
    }
  }
};

export {
  getMembersSchema,
  updateMemberPermissionSchema,
  removeMemberSchema,
  changeMaintainerSchema
};