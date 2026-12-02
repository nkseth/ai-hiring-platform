// Schema definitions for coupon routes

const getCouponsSchema = {
  description: 'Get all coupons with pagination and filtering',
  tags: ['coupons'],
  summary: 'Get All Coupons',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      uniqueId: { type: 'string' },
      isActive: { type: 'string', enum: ['true', 'false'] },
      page: { type: 'integer', minimum: 1 },
      pageSize: { type: 'integer', minimum: 1, maximum: 100 },
      sortBy: { type: 'string', enum: ['createdAt', 'expiryDate', 'amount', 'uniqueId'] },
      sortOrder: { type: 'string', enum: ['asc', 'desc'] }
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
              uniqueId: { type: 'string' },
              redeemLimit: { type: ['integer', 'null'] },
              amount: { type: 'number' },
              createdBy: { type: 'integer' },
              creationReason: { type: 'string' },
              description: { type: ['string', 'null'] },
              expiryDate: { type: 'string', format: 'date-time' },
              forSpecificOrganizations: { type: 'boolean' },
              oneTime: { type: 'boolean' },
              isActive: { type: 'boolean' },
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
  }
};

const getCouponByIdSchema = {
  description: 'Get coupon by ID',
  tags: ['coupons'],
  summary: 'Get Coupon Details',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        uniqueId: { type: 'string' },
        redeemLimit: { type: ['integer', 'null'] },
        amount: { type: 'number' },
        createdBy: { type: 'integer' },
        creationReason: { type: 'string' },
        description: { type: ['string', 'null'] },
        expiryDate: { type: 'string', format: 'date-time' },
        forSpecificOrganizations: { type: 'boolean' },
        oneTime: { type: 'boolean' },
        isActive: { type: 'boolean' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  }
};

const createCouponSchema = {
  description: 'Create a new coupon',
  tags: ['coupons'],
  summary: 'Create New Coupon',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['uniqueId', 'amount', 'creationReason', 'expiryDate'],
    properties: {
      uniqueId: { type: 'string' },
      redeemLimit: { type: ['integer', 'null'] },
      amount: { type: 'number' },
      creationReason: { type: 'string' },
      description: { type: ['string', 'null'] },
      expiryDate: { type: 'string', format: 'date-time' },
      forSpecificOrganizations: { type: 'boolean' },
      oneTime: { type: 'boolean' },
      forOrganizationIds: { 
        type: 'array',
        items: { type: 'integer' }
      }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        uniqueId: { type: 'string' },
        redeemLimit: { type: ['integer', 'null'] },
        amount: { type: 'number' },
        createdBy: { type: 'integer' },
        creationReason: { type: 'string' },
        description: { type: ['string', 'null'] },
        expiryDate: { type: 'string', format: 'date-time' },
        forSpecificOrganizations: { type: 'boolean' },
        oneTime: { type: 'boolean' },
        isActive: { type: 'boolean' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  }
};

const updateCouponSchema = {
  description: 'Update an existing coupon',
  tags: ['coupons'],
  summary: 'Update Coupon',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' }
    }
  },
  body: {
    type: 'object',
    properties: {
      redeemLimit: { type: ['integer', 'null'] },
      amount: { type: 'number' },
      description: { type: ['string', 'null'] },
      expiryDate: { type: 'string', format: 'date-time' },
      isActive: { type: 'boolean' },
      forSpecificOrganizations: { type: 'boolean' },
      oneTime: { type: 'boolean' },
      forOrganizationIds: { 
        type: 'array',
        items: { type: 'integer' }
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        uniqueId: { type: 'string' },
        redeemLimit: { type: ['integer', 'null'] },
        amount: { type: 'number' },
        createdBy: { type: 'integer' },
        creationReason: { type: 'string' },
        description: { type: ['string', 'null'] },
        expiryDate: { type: 'string', format: 'date-time' },
        forSpecificOrganizations: { type: 'boolean' },
        oneTime: { type: 'boolean' },
        isActive: { type: 'boolean' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  }
};

const deleteCouponSchema = {
  description: 'Delete a coupon',
  tags: ['coupons'],
  summary: 'Delete Coupon',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' }
    }
  },
  response: {
    204: {
      type: 'null'
    }
  }
};

const applyCouponSchema = {
  description: 'Apply a coupon to an organization',
  tags: ['coupons'],
  summary: 'Apply Coupon',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['uniqueId', 'organizationId'],
    properties: {
      uniqueId: { type: 'string' },
      organizationId: { type: 'integer' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        coupon: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            uniqueId: { type: 'string' },
            amount: { type: 'number' },
            expiryDate: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }
};

const getOrganizationOptionsSchema = {
  description: 'Get organization options with search',
  tags: ['organizations'],
  summary: 'Get organization options',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      email: { type: 'string' }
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

export  {
  getCouponsSchema,
  getCouponByIdSchema,
  createCouponSchema,
  updateCouponSchema,
  deleteCouponSchema,
  applyCouponSchema,
  getOrganizationOptionsSchema
};