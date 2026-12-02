const getCurrentUserSchema = {
  description: "Get current authenticated user profile information",
  tags: ["user"],
  summary: "User Details",
  security: [
    {
      bearerAuth: [],
    },
  ],
  response: {
    200: {
      type: "object",
      properties: {
        user: {
          type: "object",
          properties: {
            id: { type: "number" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" },
            phone: { type: "string" },
            title: { type: "string", nullable: true },
            joid: { type: "string" },
            avatar: { type: "string", nullable: true },
            emailVerified: { type: "boolean" },
            mobileVerified: { type: "boolean" },
            currentOrganizationId: { type: "integer", nullable: true },
            currentOrgRoles: {
              type: "object",
              properties: {
                isMember: { type: "boolean" },
                isMaintainer: { type: "boolean" },
                isCreator: { type: "boolean" },
              },
            },
            currentOrgVerified: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        message: { type: "string" },
        organizationContext: {
          type: "object",
          properties: {
            currentOrgRoles: {
              type: "object",
              properties: {
                isMember: { type: "boolean" },
                isMaintainer: { type: "boolean" },
                isCreator: { type: "boolean" },
              },
            },
            currentOrgVerified: { type: "boolean" },
          },
        },
      },
    },
  },
};

const getAllUsersSchema = {
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", default: 1 },
      pageSize: { type: "integer", default: 10 },
      search: { type: "string" },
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
              id: { type: "number" },
              firstName: { type: "string" },
              lastName: { type: "string" },
              email: { type: "string" },
              joid: { type: "string" },
              title: { type: "string", nullable: true },
              avatar: { type: "string", nullable: true },
              emailVerified: { type: "boolean" },
              mobileVerified: { type: "boolean" },
              createdAt: { type: "string", format: "date-time" },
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
  description: "Get a list of all users with non-sensitive information",
  tags: ["user"],
  summary: "Get All Users",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const changeOrganizationSchema = {
  body: {
    type: "object",
    properties: {
      organizationId: { type: "integer" },
    },
    required: ["organizationId"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        user: {
          type: "object",
          properties: {
            id: { type: "number" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" },
            phone: { type: "string" },
            title: { type: "string", nullable: true },
            joid: { type: "string" },
            avatar: { type: "string", nullable: true },
            emailVerified: { type: "boolean" },
            mobileVerified: { type: "boolean" },
            currentOrganizationId: { type: "integer", nullable: true },
            currentOrgRoles: {
              type: "object",
              properties: {
                isMember: { type: "boolean" },
                isMaintainer: { type: "boolean" },
                isCreator: { type: "boolean" },
              },
            },
            currentOrgVerified: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        message: { type: "string" },
        organizationContext: {
          type: "object",
          properties: {
            currentOrgRoles: {
              type: "object",
              properties: {
                isMember: { type: "boolean" },
                isMaintainer: { type: "boolean" },
                isCreator: { type: "boolean" },
              },
            },
            currentOrgVerified: { type: "boolean" },
          },
        },
      },
    },
  },
  description: "User can switch or Change Organization",
  tags: ["user"],
  summary: "Change Organization",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const getMyOrganizationsSchema = {
  response: {
    200: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "integer" },
          orgId: { type: "string" },
          name: { type: "string" },
          email: { type: "string" },
          domain: { type: "string" },
          uniqueId: { type: "string" },
          category: { type: "string" },
          industry: { type: "string" },
          maintainerId: { type: "integer" },
          verified: { type: "boolean" },
          createdBy: { type: "integer" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
    },
  },
  description: "Get all organizations for the logged-in user",
  tags: ["user"],
  summary: "Get My Organizations",
  security: [{ bearerAuth: [] }],
};

const createOrganizationSchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
      email: { type: "string" },
      domain: { type: "string" },
      category: {
        type: "string",
        enum: [
          "ENTERPRISE",
          "STARTUP",
          "GOVERNMENT",
          "NONPROFIT",
          "EDUCATIONAL",
          "OTHER",
        ],
      },
      industry: { type: "string" },
      country: { type: "string" },
      countryCode: { type: "string" },
      timezone: { type: "string" }, // Optional timezone field
    },
    required: [
      "name",
      "domain",
      "category",
      "industry",
      "country",
      "countryCode",
    ],
  },
  response: {
    201: {
      type: "object",
      properties: {
        organization: {
          type: "object",
          properties: {
            id: { type: "integer" },
            orgId: { type: "string" },
            name: { type: "string" },
            email: { type: "string" },
            domain: { type: "string" },
            uniqueId: { type: "string" },
            category: { type: "string" },
            industry: { type: "string" },
            country: { type: "string" },
            countryCode: { type: "string" },
            maintainerId: { type: "integer" },
            documentsId: { type: "integer" },
            verified: { type: "boolean" },
            createdBy: { type: "integer" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        user: {
          type: "object",
          properties: {
            id: { type: "number" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" },
            phone: { type: "string" },
            title: { type: "string", nullable: true },
            joid: { type: "string" },
            avatar: { type: "string", nullable: true },
            emailVerified: { type: "boolean" },
            mobileVerified: { type: "boolean" },
            currentOrganizationId: { type: "integer", nullable: true },
            currentOrgRoles: {
              type: "object",
              properties: {
                isMember: { type: "boolean" },
                isMaintainer: { type: "boolean" },
                isCreator: { type: "boolean" },
              },
            },
            currentOrgVerified: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        message: { type: "string" },
        organizationContext: {
          type: "object",
          properties: {
            currentOrgRoles: {
              type: "object",
              properties: {
                isMember: { type: "boolean" },
                isMaintainer: { type: "boolean" },
                isCreator: { type: "boolean" },
              },
            },
            currentOrgVerified: { type: "boolean" },
          },
        },
      },
    },
  },
  description: "Create a new organization",
  tags: ["user"],
  summary: "Create Own Organization",
  security: [{ bearerAuth: [] }],
};

export const getMyOrganizationsListSchema = {
  description:
    "Get a paginated list of organizations the current user belongs to",
  tags: ["user"],
  summary: "Get My Organizations List",
  security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", minimum: 1, default: 1 },
      limit: { type: "integer", minimum: 1, maximum: 100, default: 10 },
      search: { type: "string" },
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
              email: { type: "string" },
              domain: { type: "string" },
              category: { type: "string" },
              country: { type: "string" },
              countryCode: { type: "string" },
              industry: { type: "string" },
              verified: { type: "boolean" },
              createdBy: { type: "integer" },
              maintainerId: { type: "integer" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              userRole: {
                type: "object",
                properties: {
                  member: { type: "boolean" },
                  maintainer: { type: "boolean" },
                  creator: { type: "boolean" },
                },
              },
            },
          },
        },
        pagination: {
          type: "object",
          properties: {
            total: { type: "integer" },
            page: { type: "integer" },
            limit: { type: "integer" },
            pages: { type: "integer" },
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
};

export {
  getCurrentUserSchema,
  getAllUsersSchema,
  changeOrganizationSchema,
  getMyOrganizationsSchema,
  createOrganizationSchema,
};
