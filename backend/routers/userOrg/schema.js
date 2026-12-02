export const createUserSchema = {
  tags: ["admin-users"],
  description: "Create a new user",
  summary: "User Details",
  security: [
    {
      bearerAuth: [],
    },
  ],

  body: {
    type: "object",
    required: ["firstName", "lastName", "email", "phone", "password", "joid"],
    properties: {
      firstName: { type: "string" },
      lastName: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string" },
      password: { type: "string", minLength: 6 },
      joid: { type: "string" },
      title: { type: "string" },
      avatar: { type: "string" },
      role: { type: "string", enum: ["USER", "ADMIN"] },
      claimed: { type: "boolean" },
      accountStatus: { type: "boolean" },
      emailVerified: { type: "boolean" },
      mobileVerified: { type: "boolean" },
    },
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "number" },
        email: { type: "string" },
        firstName: { type: "string" },
        lastName: { type: "string" },
      },
    },
  },
};

export const getAllUsersSchema = {
  tags: ["admin-users"],
  description: "Get all users with pagination, search, sorting, and filters",
  querystring: {
    type: "object",
    properties: {
      // Pagination
      page: { type: "integer", minimum: 1, default: 1 },
      pageSize: { type: "integer", minimum: 1, maximum: 100, default: 10 },

      // Search
      search: { type: "string", default: "" },

      // Sorting
      sortBy: {
        type: "string",
        enum: ["firstName", "lastName", "email", "createdAt", "title"],
        default: "createdAt",
      },
      sortOrder: {
        type: "string",
        enum: ["asc", "desc"],
        default: "desc",
      },

      // Filters
      role: {
        type: "string",
        enum: ["USER", "ADMIN"],
      },
      accountStatus: { type: "boolean" },
      emailVerified: { type: "boolean" },
      mobileVerified: { type: "boolean" },
      claimed: { type: "boolean" },

      // Date range filters
      createdAtStart: {
        type: "string",
        format: "date-time",
      },
      createdAtEnd: {
        type: "string",
        format: "date-time",
      },

      // Title filter
      title: { type: "string" },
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
              firstName: { type: "string" },
              lastName: { type: "string" },
              email: { type: "string" },
              phone: { type: "string" },
              title: { type: "string" },
              avatar: { type: "string" },
              role: { type: "string" },
              accountStatus: { type: "boolean" },
              emailVerified: { type: "boolean" },
              mobileVerified: { type: "boolean" },
              claimed: { type: "boolean" },
              createdAt: { type: "string" },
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
  security: [
    {
      bearerAuth: [],
    },
  ],
};

export const getUserByIdSchema = {
  tags: ["admin-users"],
  description: "Get user by ID",
  security: [
    {
      bearerAuth: [],
    },
  ],
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
};

export const updateUserSchema = {
  tags: ["admin-users"],
  description:
    "Update user by ID - all fields are optional and can be updated independently",
  security: [
    {
      bearerAuth: [],
    },
  ],
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
  body: {
    type: "object",
    additionalProperties: false, // Prevents extra properties
    properties: {
      // Basic user information
      firstName: {
        type: "string",
        maxLength: 100,
        description: "User's first name",
      },
      lastName: {
        type: "string",
        maxLength: 100,
        description: "User's last name",
      },
      email: {
        type: "string",
        format: "email",
        maxLength: 255,
        description: "User's email address",
      },
      phone: {
        type: "string",
        maxLength: 20,
        description: "User's phone number",
      },
      title: {
        type: "string",
        maxLength: 100,
        description: "User's job title",
      },
      avatar: {
        type: "string",
        maxLength: 500,
        description: "URL to user's avatar image",
      },

      // Status fields
      accountStatus: {
        type: "boolean",
        description: "Whether the user account is active",
      },
      emailVerified: {
        type: "boolean",
        description: "Whether the user's email is verified",
      },
      mobileVerified: {
        type: "boolean",
        description: "Whether the user's mobile number is verified",
      },
      claimed: {
        type: "boolean",
        description: "Whether the user account has been claimed",
      },

      // Role field
      role: {
        type: "string",
        enum: ["USER", "ADMIN", "SUPER_ADMIN"], // Adjust based on your UserEditRoles enum
        description: "User's role in the system",
      },

      // Timestamp field
      lastLogin: {
        type: "string",
        format: "date-time",
        description: "User's last login timestamp",
      },
    },
  },
  response: {
    200: {
      type: "object",
      description: "Updated user object",
      properties: {
        id: { type: "integer" },
        firstName: { type: "string" },
        lastName: { type: "string" },
        email: { type: "string" },
        phone: { type: "string" },
        joid: { type: "string" },
        accountStatus: { type: "boolean" },
        emailVerified: { type: "boolean" },
        mobileVerified: { type: "boolean" },
        claimed: { type: "boolean" },
        role: { type: "string" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
        // Add other fields as needed for response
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

export const deleteUserSchema = {
  tags: ["admin-users"],
  description: "Delete user by ID",
  security: [
    {
      bearerAuth: [],
    },
  ],
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "integer" },
    },
  },
};

export const generateTempTokenSchema = {
  tags: ["admin-users"],
  description: "Generate temporary login token and send OTP to user phone",
  summary: "Generate Temporary Login Token",
  body: {
    type: "object",
    required: ["email"],
    properties: {
      email: {
        type: "string",

        description: "User email address",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        tempAccessToken: { type: "string" },
        expiresAt: { type: "string", format: "date-time" },
        message: { type: "string" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    429: {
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

export const loginWithTempTokenSchema = {
  tags: ["admin-users"],
  description: "Login using temporary access token and OTP",
  summary: "Login with Temporary Token",
  body: {
    type: "object",
    required: ["tempAccessToken", "otp"],
    properties: {
      tempAccessToken: {
        type: "string",
        description:
          "Temporary access token received from generate-temp-token endpoint",
      },
      otp: {
        type: "string",
        pattern: "^\\d{4}$",
        description: "4-digit OTP sent to user phone",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        token: { type: "string" },
        type: { type: "string" },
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
            expiresAt: { type: "string", format: "date-time" },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    401: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    429: {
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
