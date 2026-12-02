const createUserSchema = {
  body: {
    type: "object",
    properties: {
      firstName: { type: "string" },
      lastName: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string" },
      password: { type: "string", minLength: 6 },
      title: { type: "string" },
    },
    required: ["firstName", "lastName", "email", "phone", "password"],
  },
  response: {
    201: {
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
        token: { type: "string" },
        type: { type: "string" },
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
  description: "Create a new user account with personal information",
  tags: ["auth"],
  summary: "User Registration",
};

const loginSchema = {
  body: {
    type: "object",
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string" },
    },
    required: ["email", "password"],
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
        token: { type: "string" },
        type: { type: "string" },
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
  description:
    "Login with email and password to get an authentication token and user data",
  tags: ["auth"],
  summary: "User Login",
};

const sendOtpSchema = {
  body: {
    type: "object",
    properties: {
      verificationType: { type: "string", enum: ["EMAIL", "PHONE"] },
    },
    required: ["verificationType"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "number" },
        userId: { type: "number" },
        verificationType: { type: "string" },
        verificationToken: { type: "string" },
      },
    },
  },
  description: "Send a verification OTP to email or mobile phone",
  tags: ["auth"],
  summary: "Send Verification OTP",
};

const verifyUserSchema = {
  body: {
    type: "object",
    properties: {
      verificationType: { type: "string", enum: ["EMAIL", "PHONE"] },
      verificationValue: { type: "string" },
    },
    required: ["verificationType", "verificationValue"],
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
            success: { type: "boolean" },
          },
        },
      },
    },
  },
  description: "Verify user email or mobile phone using OTP",
  tags: ["auth"],
  summary: "Verify User Identity",
};

const updatePasswordSchema = {
  body: {
    type: "object",
    properties: {
      oldPassword: { type: "string" },
      newPassword: { type: "string", minLength: 6 },
    },
    required: ["oldPassword", "newPassword"],
  },
  response: {
    200: {
      message: { type: "string" },
    },
  },
  description: "Update user password with old and new password",
  tags: ["auth"],
  summary: "Change Password",
};

const getUserSchema = {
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
  description: "Get current authenticated user profile information",
  tags: ["auth"],
  summary: "Get User Profile",
};

const forgotPasswordSchema = {
  body: {
    type: "object",
    properties: {
      email: { type: "string", format: "email" },
    },
    required: ["email"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
      },
    },
  },
  description:
    "Request a password reset link to be sent to the user's email address",
  tags: ["auth"],
  summary: "Forgot Password",
};

const resetPasswordSchema = {
  body: {
    type: "object",
    properties: {
      token: { type: "string" },
      newPassword: { type: "string", minLength: 6 },
    },
    required: ["token", "newPassword"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
      },
    },
  },
  description: "Reset password using a valid reset token and new password",
  tags: ["auth"],
  summary: "Reset Password",
};

export {
  createUserSchema,
  loginSchema,
  sendOtpSchema,
  verifyUserSchema,
  updatePasswordSchema,
  getUserSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
