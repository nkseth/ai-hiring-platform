const getOrganizationsSchema = {
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", default: 1, description: "Page number" },
      pageSize: {
        type: "integer",
        default: 10,
        description: "Number of items per page",
      },
      search: {
        type: "string",
        description: "Search across organization name, email, and domain",
      },
      industry: {
        type: "string",
        description: "Filter organizations by industry",
      },
      category: {
        type: "string",
        description:
          "Filter organizations by category (ENTERPRISE, STARTUP, GOVERNMENT, NONPROFIT, EDUCATIONAL, OTHER)",
      },
      country: {
        type: "string",
        description: "Filter organizations by country",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        organizations: {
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
              country: { type: "string" },
              maintainerId: { type: "integer" },
              maintainer: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  email: { type: "string" },
                },
              },
              creator: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  email: { type: "string" },
                },
              },
              verified: { type: "boolean" },
              createdBy: { type: "integer" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
            },
          },
        },
        total: { type: "integer" },
        page: { type: "integer" },
        pageSize: { type: "integer" },
        totalPages: { type: "integer" },
      },
    },
  },
  description: "Get a paginated list of organizations (Admin)",
  tags: ["adminOrg"],
  summary: "Get Organizations",
  security: [{ bearerAuth: [] }],
};

const getOrganizationByIdSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "string" },
    },
    required: ["id"],
  },
  response: {
    200: {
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
  description: "Get a single organization by its ID (Admin)",
  tags: ["adminOrg"],
  summary: "Get Organization By ID",
  security: [{ bearerAuth: [] }],
};

const createOrganizationSchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
      email: { type: "string" },
      domain: { type: "string" },
      category: { type: "string" },
      industry: { type: "string" },
      country: { type: "string" },
      timezone: { type: "string" }, // Optional timezone field
      currencyId: { type: "string" }, // Optional: auto-set currency on org creation
    },
    required: ["name", "email", "domain", "category", "industry", "country"],
  },
  response: {
    201: {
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
        maintainerId: { type: "integer" },
        verified: { type: "boolean" },
        createdBy: { type: "integer" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },
  },
  description: "Create a new organization (Admin)",
  tags: ["adminOrg"],
  summary: "Create Organization",
  security: [{ bearerAuth: [] }],
};

const updateOrganizationSchema = {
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
      name: { type: "string" },
      email: { type: "string" },
      domain: { type: "string" },
      category: { type: "string" },
      industry: { type: "string" },
      maintainerId: { type: "integer" },
      verified: { type: "boolean" },
    },
  },
  response: {
    200: {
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
  description: "Update an organization by its ID (Admin)",
  tags: ["adminOrg"],
  summary: "Update Organization",
  security: [{ bearerAuth: [] }],
};

const deleteOrganizationSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "string" },
    },
    required: ["id"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
      },
    },
  },
  description: "Delete an organization by its ID (Admin)",
  tags: ["adminOrg"],
  summary: "Delete Organization",
  security: [{ bearerAuth: [] }],
};

export const getVerificationRequestsSchema = {
  querystring: {
    type: "object",
    properties: {
      page: { type: "integer", minimum: 1, default: 1 },
      pageSize: { type: "integer", minimum: 1, maximum: 100, default: 10 },
      search: { type: "string", default: "" },
      status: {
        type: "string",
        enum: [
          "ALL",
          "PENDING",
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED",
          "RESUBMITTED",
        ],
        default: "ALL",
      },
      category: { type: "string" },
      industry: { type: "string" },
      country: { type: "string" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        verificationRequests: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              organizationId: { type: "integer" },
              status: {
                type: "string",
                enum: [
                  "PENDING",
                  "UNDER_REVIEW",
                  "APPROVED",
                  "REJECTED",
                  "RESUBMITTED",
                ],
              },
              submittedAt: { type: "string", format: "date-time" },
              reviewedAt: { type: ["string", "null"], format: "date-time" },
              rejectionReason: { type: ["string", "null"] },
              organization: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  name: { type: "string" },
                  email: { type: "string", format: "email" },
                  domain: { type: "string" },
                  category: { type: "string" },
                  industry: { type: "string" },
                  country: { type: "string" },
                  verified: { type: "boolean" },
                  creator: {
                    type: "object",
                    properties: {
                      firstName: { type: "string" },
                      lastName: { type: "string" },
                      email: { type: "string", format: "email" },
                    },
                  },
                  maintainer: {
                    type: "object",
                    properties: {
                      firstName: { type: "string" },
                      lastName: { type: "string" },
                      email: { type: "string", format: "email" },
                    },
                  },
                },
              },
              currency: {
                type: ["object", "null"],
                properties: {
                  currency: { type: "string" },
                  defaultRate: { type: "number" },
                },
              },
              reviewer: {
                type: ["object", "null"],
                properties: {
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  email: { type: "string", format: "email" },
                },
              },
              documentStats: {
                type: "object",
                properties: {
                  total: { type: "integer" },
                  approved: { type: "integer" },
                  rejected: { type: "integer" },
                  pending: { type: "integer" },
                },
              },
            },
          },
        },
        total: { type: "integer" },
        page: { type: "integer" },
        pageSize: { type: "integer" },
        totalPages: { type: "integer" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description:
    "Get all verification requests with filtering and pagination (Admin only)",
  tags: ["adminOrg"],
  summary: "Get All Verification Requests",
  security: [{ bearerAuth: [] }],
};

export const updateVerificationStatusSchema = {
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string" },
    },
  },
  body: {
    type: "object",
    required: ["status"],
    properties: {
      status: {
        type: "string",
        enum: ["APPROVED", "REJECTED", "UNDER_REVIEW"],
      },
      rejectionReason: { type: "string" },
      currencyId: { type: "integer" },
      paymentGateway: {
        type: "string",
        enum: ["STRIPE", "RAZORPAY", "PAYPAL", "BANK_TRANSFER"],
        description: "Payment gateway to be assigned when approving organization"
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
        verificationRequest: {
          type: "object",
          properties: {
            id: { type: "integer" },
            status: {
              type: "string",
              enum: ["APPROVED", "REJECTED", "UNDER_REVIEW"],
            },
            reviewedAt: { type: "string", format: "date-time" },
            currencyId: { type: ["integer", "null"] },
            paymentGateway: {
              type: ["string", "null"],
              enum: ["STRIPE", "RAZORPAY", "PAYPAL", "BANK_TRANSFER", null]
            },
            customerCreated: { type: "boolean" },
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
    404: {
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
  description: "Update the status of a verification request (Admin only)",
  tags: ["adminOrg"],
  summary: "Update Verification Status",
  security: [{ bearerAuth: [] }],
};
export const reviewDocumentSchema = {
  params: {
    type: "object",
    required: ["id", "documentId"],
    properties: {
      id: { type: "string" },
      documentId: { type: "string" },
    },
  },
  body: {
    type: "object",
    required: ["status"],
    properties: {
      status: {
        type: "string",
        enum: ["APPROVED", "REJECTED"],
      },
      rejectionReason: { type: "string" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
        documentReview: {
          type: "object",
          properties: {
            id: { type: "integer" },
            documentName: { type: "string" },
            status: {
              type: "string",
              enum: ["APPROVED", "REJECTED"],
            },
            rejectionReason: { type: ["string", "null"] },
            reviewedAt: { type: "string", format: "date-time" },
            attachment: {
              type: ["object", "null"],
              properties: {
                id: { type: "integer" },
                attachmentName: { type: "string" },
                attachmentPath: { type: "string" },
                attachmentSize: { type: "integer" },
                contentType: { type: ["string", "null"] },
              },
            },
            reviewer: {
              type: ["object", "null"],
              properties: {
                firstName: { type: "string" },
                lastName: { type: "string" },
                email: { type: "string", format: "email" },
              },
            },
          },
        },
        allDocumentsReviewed: { type: "boolean" },
        canApproveRequest: { type: "boolean" },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    404: {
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
  description:
    "Review an individual document in a verification request (Admin only)",
  tags: ["adminOrg"],
  summary: "Review Document",
  security: [{ bearerAuth: [] }],
};

export const getVerificationRequestSchema = {
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        verificationRequest: {
          type: "object",
          properties: {
            id: { type: "integer" },
            organizationId: { type: "integer" },
            status: {
              type: "string",
              enum: [
                "PENDING",
                "UNDER_REVIEW",
                "APPROVED",
                "REJECTED",
                "RESUBMITTED",
              ],
            },
            submittedAt: { type: "string", format: "date-time" },
            reviewedAt: { type: ["string", "null"], format: "date-time" },
            rejectionReason: { type: ["string", "null"] },
            requiredDocuments: { type: "array" },
            organization: {
              type: "object",
              properties: {
                id: { type: "integer" },
                name: { type: "string" },
                email: { type: "string", format: "email" },
                domain: { type: "string" },
                category: { type: "string" },
                industry: { type: "string" },
                country: { type: "string" },
                verified: { type: "boolean" },
                creator: {
                  type: "object",
                  properties: {
                    firstName: { type: "string" },
                    lastName: { type: "string" },
                    email: { type: "string", format: "email" },
                  },
                },
                maintainer: {
                  type: "object",
                  properties: {
                    firstName: { type: "string" },
                    lastName: { type: "string" },
                    email: { type: "string", format: "email" },
                  },
                },
              },
            },
            currency: {
              type: ["object", "null"],
              properties: {
                currencyId: { type: "integer" },
                currency: { type: "string" },
                defaultRate: { type: "number" },
              },
            },
            reviewer: {
              type: ["object", "null"],
              properties: {
                firstName: { type: "string" },
                lastName: { type: "string" },
                email: { type: "string", format: "email" },
              },
            },
            documentReviews: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  documentName: { type: "string" },
                  status: {
                    type: "string",
                    enum: ["PENDING", "APPROVED", "REJECTED"],
                  },
                  rejectionReason: { type: ["string", "null"] },
                  reviewedAt: { type: ["string", "null"], format: "date-time" },
                  attachment: {
                    type: ["object", "null"],
                    properties: {
                      id: { type: "integer" },
                      attachmentName: { type: "string" },
                      attachmentPath: { type: "string" },
                      attachmentSize: { type: "integer" },
                      contentType: { type: ["string", "null"] },
                      createdAt: { type: "string", format: "date-time" },
                    },
                  },
                  reviewer: {
                    type: ["object", "null"],
                    properties: {
                      firstName: { type: "string" },
                      lastName: { type: "string" },
                      email: { type: "string", format: "email" },
                    },
                  },
                },
              },
            },
          },
        },
        requiredDocuments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              description: { type: "string" },
              allowedFormats: { type: "array", items: { type: "string" } },
              isRequired: { type: "boolean" },
              displayOrder: { type: "integer" },
              status: {
                type: "string",
                enum: ["NOT_SUBMITTED", "PENDING", "APPROVED", "REJECTED"],
              },
              latestSubmission: {
                type: ["object", "null"],
                properties: {
                  id: { type: "integer" },
                  status: {
                    type: "string",
                    enum: ["PENDING", "APPROVED", "REJECTED"],
                  },
                  rejectionReason: { type: ["string", "null"] },
                  reviewedAt: { type: ["string", "null"], format: "date-time" },
                  submittedAt: { type: "string", format: "date-time" },
                  attachment: {
                    type: ["object", "null"],
                    properties: {
                      id: { type: "integer" },
                      attachmentName: { type: "string" },
                      attachmentPath: { type: "string" },
                      attachmentSize: { type: "integer" },
                      contentType: { type: ["string", "null"] },
                      createdAt: { type: "string", format: "date-time" },
                    },
                  },
                  reviewer: {
                    type: ["object", "null"],
                    properties: {
                      firstName: { type: "string" },
                      lastName: { type: "string" },
                      email: { type: "string", format: "email" },
                    },
                  },
                },
              },
              allSubmissions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    status: {
                      type: "string",
                      enum: ["PENDING", "APPROVED", "REJECTED"],
                    },
                    rejectionReason: { type: ["string", "null"] },
                    reviewedAt: {
                      type: ["string", "null"],
                      format: "date-time",
                    },
                    submittedAt: { type: "string", format: "date-time" },
                    attachment: {
                      type: ["object", "null"],
                      properties: {
                        id: { type: "integer" },
                        attachmentName: { type: "string" },
                        attachmentPath: { type: "string" },
                        attachmentSize: { type: "integer" },
                        contentType: { type: ["string", "null"] },
                        createdAt: { type: "string", format: "date-time" },
                      },
                    },
                    reviewer: {
                      type: ["object", "null"],
                      properties: {
                        firstName: { type: "string" },
                        lastName: { type: "string" },
                        email: { type: "string", format: "email" },
                      },
                    },
                  },
                },
              },
              submissionCount: { type: "integer" },
            },
          },
        },
        extraSubmittedDocuments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              status: {
                type: "string",
                enum: ["PENDING", "APPROVED", "REJECTED"],
              },
              latestSubmission: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  status: {
                    type: "string",
                    enum: ["PENDING", "APPROVED", "REJECTED"],
                  },
                  rejectionReason: { type: ["string", "null"] },
                  reviewedAt: { type: ["string", "null"], format: "date-time" },
                  submittedAt: { type: "string", format: "date-time" },
                  attachment: {
                    type: ["object", "null"],
                    properties: {
                      id: { type: "integer" },
                      attachmentName: { type: "string" },
                      attachmentPath: { type: "string" },
                      attachmentSize: { type: "integer" },
                      contentType: { type: ["string", "null"] },
                      createdAt: { type: "string", format: "date-time" },
                    },
                  },
                  reviewer: {
                    type: ["object", "null"],
                    properties: {
                      firstName: { type: "string" },
                      lastName: { type: "string" },
                      email: { type: "string", format: "email" },
                    },
                  },
                },
              },
              allSubmissions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    status: {
                      type: "string",
                      enum: ["PENDING", "APPROVED", "REJECTED"],
                    },
                    rejectionReason: { type: ["string", "null"] },
                    reviewedAt: {
                      type: ["string", "null"],
                      format: "date-time",
                    },
                    submittedAt: { type: "string", format: "date-time" },
                    attachment: {
                      type: ["object", "null"],
                      properties: {
                        id: { type: "integer" },
                        attachmentName: { type: "string" },
                        attachmentPath: { type: "string" },
                        attachmentSize: { type: "integer" },
                        contentType: { type: ["string", "null"] },
                        createdAt: { type: "string", format: "date-time" },
                      },
                    },
                    reviewer: {
                      type: ["object", "null"],
                      properties: {
                        firstName: { type: "string" },
                        lastName: { type: "string" },
                        email: { type: "string", format: "email" },
                      },
                    },
                  },
                },
              },
              submissionCount: { type: "integer" },
              isRequired: { type: "boolean" },
              description: { type: "string" },
            },
          },
        },
        availableCurrencies: {
          type: "array",
          items: {
            type: "object",
            properties: {
              currencyId: { type: "integer" },
              currency: { type: "string" },
              defaultRate: { type: "number" },
            },
          },
        },
        documentStats: {
          type: "object",
          properties: {
            total: { type: "integer" },
            approved: { type: "integer" },
            rejected: { type: "integer" },
            pending: { type: "integer" },
          },
        },
        requiredDocumentStats: {
          type: "object",
          properties: {
            total: { type: "integer" },
            required: { type: "integer" },
            optional: { type: "integer" },
            submitted: { type: "integer" },
            approved: { type: "integer" },
            rejected: { type: "integer" },
            pending: { type: "integer" },
            notSubmitted: { type: "integer" },
          },
        },
        reviewStatus: {
          type: "string",
          enum: [
            "INCOMPLETE",
            "UNDER_REVIEW",
            "READY_FOR_APPROVAL",
            "REQUIRES_RESUBMISSION",
          ],
        },
        nextAction: { type: "string" },
        canApproveRequest: { type: "boolean" },
        allDocumentsReviewed: { type: "boolean" },
        allRequiredDocumentsSubmitted: { type: "boolean" },
        allRequiredDocumentsApproved: { type: "boolean" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
        message: { type: "string" },
      },
    },
  },
  description:
    "Get a specific verification request with document reviews and required documents (Admin only)",
  tags: ["adminOrg"],
  summary: "Get Verification Request Details",
  security: [{ bearerAuth: [] }],
};

const getVerificationStatsSchema = {
  querystring: {
    type: "object",
    properties: {
      timeframe: {
        type: "string",
        enum: ["7d", "30d", "90d"],
        description: "Relative period to analyse (defaults to 30d)",
      },
    },
  },

  response: {
    200: {
      type: "object",
      properties: {
        summary: {
          type: "object",
          properties: {
            total: { type: "integer" },
            pending: { type: "integer" },
            approved: { type: "integer" },
            rejected: { type: "integer" },
            recent: { type: "integer" },
            approvalRate: { type: "string" }, // sent back as a fixed‑decimal string
          },
        },
        countryStats: {
          type: "array",
          items: {
            type: "object",
            properties: {
              country: { type: "string" },
              count: { type: "integer" },
            },
          },
        },
        timeframe: { type: "string", enum: ["7d", "30d", "90d"] },
      },
    },
  },

  description:
    "Return overall verification‑request metrics and per‑country counts for the chosen timeframe (Admin only)",
  tags: ["adminOrg"],
  summary: "Get Verification Statistics",
  security: [{ bearerAuth: [] }],
};

export {
  getOrganizationsSchema,
  getOrganizationByIdSchema,
  createOrganizationSchema,
  updateOrganizationSchema,
  deleteOrganizationSchema,
  getVerificationStatsSchema,
};
