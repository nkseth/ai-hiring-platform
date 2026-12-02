const joinOrganizationSchema = {
  body: {
    type: "object",
    required: ["email"],
    properties: {
      email: { type: "string", format: "email" },
      roleId: { type: "integer" },
    },
  },
  response: {
    201: {
      type: "object",
      properties: {
        message: { type: "string" },
        joinRequest: {
          type: "object",
          properties: {
            id: { type: "integer" },
            email: { type: "string" },
            status: { type: "string" },
            token: { type: "string" },
            tokenExpiry: { type: "string", format: "date-time" },
          },
        },
      },
    },
  },
  description: "Send Join Request for a organization",
  tags: ["current-organization"],
  summary: "Join Organization",
  security: [{ bearerAuth: [] }],
};

const updateCurrentOrganizationSchema = {
  body: {
    type: "object",
    properties: {
      name: { type: "string" },
      email: { type: "string" },
      domain: { type: "string" },
      uniqueId: { type: "string" },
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
      maintainerId: { type: "integer" },
      documentsId: { type: "integer" },
      verified: { type: "boolean" },
      createdBy: { type: "integer" },
      timezone: { 
        type: "string",
        description: "IANA timezone identifier (e.g., 'Asia/Kolkata', 'America/New_York')"
      },
      businessHours: {
        type: "object",
        description: "Business hours configuration for the organization",
        properties: {
          startHour: { 
            type: "integer", 
            minimum: 0, 
            maximum: 23,
            description: "Start hour in 24-hour format (0-23)"
          },
          endHour: { 
            type: "integer", 
            minimum: 0, 
            maximum: 23,
            description: "End hour in 24-hour format (0-23)"
          },
          workingDays: {
            type: "array",
            items: { 
              type: "integer", 
              minimum: 0, 
              maximum: 6 
            },
            description: "Working days (0=Sunday, 1=Monday, ..., 6=Saturday)",
            minItems: 1,
            maxItems: 7
          },
          holidays: {
            type: "array",
            items: { 
              type: "string", 
              pattern: "^\\d{4}-\\d{2}-\\d{2}$"
            },
            description: "Array of holiday dates in YYYY-MM-DD format"
          },
          customSchedule: {
            type: "object",
            description: "Custom schedules for specific days of the week",
            patternProperties: {
              "^[0-6]$": {
                type: "object",
                properties: {
                  startHour: { type: "integer", minimum: 0, maximum: 23 },
                  endHour: { type: "integer", minimum: 0, maximum: 23 }
                },
                required: ["startHour", "endHour"]
              }
            }
          }
        }
      },
      countryCode: {
        type: "string",
        pattern: "^[A-Z]{2}$",
        description: "ISO 3166-1 alpha-2 country code (e.g., 'US', 'IN', 'GB')"
      }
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
        documentsId: { type: "integer" },
        verified: { type: "boolean" },
        createdBy: { type: "integer" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
        timezone: { type: ["string", "null"] },
        businessHours: { type: ["object", "null"] },
        countryCode: { type: ["string", "null"] }
      },
    },
  },
  description: "Update the current organization details",
  tags: ["current-organization"],
  summary: "Update Current Organization",
  security: [{ bearerAuth: [] }],
};

const verifyCurrentOrganizationSchema = {
  description: "Verify organization with uploaded documents",
  tags: ["users", "current-organization"],
  summary: "Verify current organization with uploaded documents",
  security: [{ bearerAuth: [] }],
  body: {
    type: "array",
    items: {
      type: "string",
    },
    description: "Array of document names that should be verified",
    minItems: 1,
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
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
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description: "Verify organization with uploaded documents",
  tags: ["current-organization"],
  summary: "Verify Organization",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const getCurrentOrganizationSchema = {
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "integer" },
        orgId: { type: "string" },
        name: { type: "string" },
        email: { type: "string" },
        domain: { type: "string" },
        uniqueId: { type: ["string", "null"] },
        category: { type: "string" },
        industry: { type: "string" },
        country: { type: "string" },
        countryCode: { type: ["string", "null"] },
        logo: { type: ["string", "null"] },
        timezone: { type: ["string", "null"] },
        businessHours: { 
          type: ["object", "null"],
          additionalProperties: true
        },
        maintainerId: { type: "integer" },
        verified: { type: "boolean" },
        currencyId: { type: ["integer", "null"] },
        createdBy: { type: "integer" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
        codexOrgId: { type: ["integer", "null"] },
        maintainer: {
          type: "object",
          properties: {
            id: { type: "integer" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" }
          }
        },
        creator: {
          type: "object",
          properties: {
            id: { type: "integer" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            email: { type: "string" }
          }
        },
        currency: {
          type: ["object", "null"],
          properties: {
            currencyId: { type: "integer" },
            currency: { type: "string" },
            defaultRate: { type: "number" }
          }
        }
      },
    },
  },
  description: "Get current organization details with timezone and business hours",
  tags: ["current-organization"],
  summary: "Get Current Organization Details",
  security: [{ bearerAuth: [] }],
};
const updateJoinRequestStatusSchema = {
  params: {
    type: "object",
    properties: {
      id: { type: "integer" },
    },
    required: ["id"],
  },
  body: {
    type: "object",
    properties: {
      status: {
        type: "string",
        enum: ["PENDING", "REJECTED", "JOINED", "CANCELLED"],
      },
    },
    required: ["status"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        message: { type: "string" },
        request: {
          type: "object",
          properties: {
            id: { type: "integer" },
            orgId: { type: "integer" },
            email: { type: "string" },
            userId: { type: "integer", nullable: true },
            status: { type: "string" },
            token: { type: "string" },
            tokenExpiry: {
              type: "string",
              format: "date-time",
              nullable: true,
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
      },
    },
  },
  description: "Update the status of an organization join request",
  tags: ["current-organization"],
  summary: "Update Join Request Status",
  security: [{ bearerAuth: [] }],
};

const acceptJoinRequestSchema = {
  body: {
    type: "object",
    required: ["token"],
    properties: {
      token: { type: "string" },
      answer: {
        enum: ["YES", "NO"],
        default: "YES",
        type: "string",
      },
    },
  },
  response: {},
  description: "Accept Join Request for a organization",
  tags: ["current-organization"],
  summary: "Accept Join Organization",
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const getJoinRequestsSchema = {
  querystring: {
    type: "object",
    properties: {
      page: {
        type: "integer",
        minimum: 1,
        default: 1,
      },
      pageSize: {
        type: "integer",
        minimum: 1,
        maximum: 100,
        default: 10,
      },
      status: {
        type: "string",
        enum: ["PENDING", "CANCELLED", "REJECTED", "JOINED"],
        default: "PENDING",
      },
      search: {
        type: "string",
        maxLength: 255,
      },
      createdAtFrom: {
        type: "string",
        format: "date-time",
      },
      createdAtTo: {
        type: "string",
        format: "date-time",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        requests: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              email: { type: "string" },
              status: { type: "string" },
              orgId: { type: "integer" },
              userId: { type: ["integer", "null"] },
              creatorId: { type: ["integer", "null"] },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              user: {
                type: ["object", "null"],
                properties: {
                  id: { type: "integer" },
                  firstName: { type: ["string", "null"] },
                  lastName: { type: ["string", "null"] },
                  email: { type: "string" },
                },
              },
              creator: {
                type: ["object", "null"],
                properties: {
                  id: { type: "integer" },
                  firstName: { type: ["string", "null"] },
                  lastName: { type: ["string", "null"] },
                  email: { type: "string" },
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
  },
  description: "Get all join requests for the current organization",
  tags: ["current-organization"],
  summary: "Get Organization Join Requests",
  security: [{ bearerAuth: [] }],
};
const getJoinRequestByIdSchema = {
  params: {
    type: "object",
    properties: {
      token: { type: "string" },
    },
    required: ["token"],
  },
  response: {},
  description: "Get organization join request by token",
  tags: ["current-organization"],
  summary: "Get Join Request by Token",
  security: [
    {
      bearerAuth: [],
    },
  ],
};
const uploadFileAttachmentSchema = {
  description: "Upload a file attachment for organization verification",
  tags: ["current-organization"],
  summary: "Upload organization verification document",
  consumes: ["multipart/form-data"],
  security: [{ bearerAuth: [] }],
  // body: {
  //   type: 'object',
  //   properties: {
  //     file: {
  //       type: 'object',
  //       description: 'The file to upload'
  //     },
  //     name: {
  //       type: 'object',
  //       properties: {
  //         value: { type: 'string' }
  //       },
  //       description: 'The name of the file'
  //     },
  //     size: {
  //       type: 'object',
  //       properties: {
  //         value: { type: 'string' }
  //       },
  //       description: 'The size of the file in bytes'
  //     }
  //   },
  //   required: ['file', 'name', 'size']
  // },
  response: {
    200: {
      type: "object",
      properties: {
        response: {
          type: "object",
          properties: {
            url: { type: "string" },
            filename: { type: "string" },
            originalName: { type: "string" },
            size: { type: "number" },
            contentType: { type: "string" },
          },
        },
        attachment: {
          type: "object",
          properties: {
            id: { type: "number" },
            attachmentPath: { type: "string" },
            organizationId: { type: "number" },
            attachmentName: { type: "string" },
            attachmentSize: { type: "number" },
            attachmentType: { type: "string" },
            createdBy: { type: "number" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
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
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

export {
  joinOrganizationSchema,
  updateCurrentOrganizationSchema,
  verifyCurrentOrganizationSchema,
  getCurrentOrganizationSchema,
  updateJoinRequestStatusSchema,
  getJoinRequestsSchema,
  getJoinRequestByIdSchema,
  acceptJoinRequestSchema,
  uploadFileAttachmentSchema,
};

export const uploadDocsSchema = {
  consumes: ["multipart/form-data"],
  body: {
    type: "object",
    required: ["file", "name", "size"],
    properties: {
      file: {
        type: "object",
        description: "File to upload",
      },
      name: {
        type: "object",
        properties: {
          value: { type: "string" },
        },
      },
      size: {
        type: "object",
        properties: {
          value: { type: "string" },
        },
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        response: {
          type: "object",
          properties: {
            filename: { type: "string" },
            url: { type: "string" },
          },
        },
        attachment: {
          type: "object",
          properties: {
            id: { type: "integer" },
            attachmentName: { type: "string" },
            attachmentPath: { type: "string" },
            attachmentSize: { type: "integer" },
            attachmentType: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
      },
    },
  },
  description: "Upload verification document attachment",
  tags: ["organization-verification"],
  summary: "Upload Verification Document",
  security: [{ bearerAuth: [] }],
};

export const verifyOrganizationRequestSchema = {
  body: {
    type: "object",
    required: ["documents"],
    properties: {
      documents: {
        type: "array",
        items: {
          type: "object",
          required: ["name", "filename"],
          properties: {
            name: { type: "string" },
            filename: { type: "string" },
          },
        },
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
            organizationId: { type: "integer" },
            status: { type: "string" },
            submittedAt: { type: "string", format: "date-time" },
            documentsCount: { type: "integer" },
            isResubmission: { type: "boolean" },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
        rejectedDocuments: {
          type: "array",
          items: { type: "string" },
        },
      },
    },
    403: {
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
    "Submit or resubmit a verification request for the organization. For resubmission, only rejected documents should be included.",
  tags: ["organization-verification"],
  summary: "Submit or Resubmit Verification Request",
  security: [{ bearerAuth: [] }],
};
export const verificationStatusSchema = {
  response: {
    200: {
      type: "object",
      properties: {
        verificationRequest: {
          type: ["object", "null"],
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
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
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
            organization: {
              type: "object",
              properties: {
                name: { type: "string" },
                country: { type: "string" },
                verified: { type: "boolean" },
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
        documentStats: {
          type: "object",
          properties: {
            total: { type: "integer" },
            approved: { type: "integer" },
            rejected: { type: "integer" },
            pending: { type: "integer" },
            submitted: { type: "integer" },
            notSubmitted: { type: "integer" },
          },
        },
        rejectedDocuments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              documentName: { type: "string" },
              rejectionReason: { type: "string" },
              reviewedAt: { type: "string", format: "date-time" },
            },
          },
        },
        canResubmit: { type: "boolean" },
        requiredDocuments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              description: { type: ["string", "null"] },
              allowedFormats: {
                type: "array",
                items: { type: "string" },
              },
              isRequired: { type: "boolean" },
              displayOrder: { type: "integer" },
              status: {
                type: "string",
                enum: ["NOT_SUBMITTED", "PENDING", "APPROVED", "REJECTED"],
              },
              latestReview: {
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
            },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        error: {
          type: "string",
          example: "No current organization selected.",
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: {
          type: "string",
          example: "Failed to fetch verification status",
        },
      },
    },
  },
  description: "Get the current verification status for the organization",
  tags: ["organization-verification"],
  summary: "Get Verification Status",
  security: [{ bearerAuth: [] }],
};

// export const requiredDocumentsSchema = {
//   response: {
//     200: {
//       type: "object",
//       properties: {
//         requiredDocuments: {
//           type: "array",
//           items: {
//             type: "object",
//             properties: {
//               id: { type: "integer" },
//               name: { type: "string" },
//               description: { type: ["string", "null"] },
//               allowedFormats: {
//                 type: "array",
//                 items: { type: "string" },
//               },
//               isRequired: { type: "boolean" },
//               displayOrder: { type: "integer" },
//               latestReview: {
//                 type: ["object", "null"],
//                 properties: {
//                   id: { type: "integer" },
//                   status: {
//                     type: "string",
//                     enum: ["PENDING", "APPROVED", "REJECTED"],
//                   },
//                   rejectionReason: { type: ["string", "null"] },
//                   reviewedAt: { type: ["string", "null"], format: "date-time" },
//                   submittedAt: { type: "string", format: "date-time" },
//                   attachment: {
//                     type: ["object", "null"],
//                     properties: {
//                       id: { type: "integer" },
//                       attachmentName: { type: "string" },
//                       attachmentPath: { type: "string" },
//                       attachmentSize: { type: "integer" },
//                       contentType: { type: ["string", "null"] },
//                       createdAt: { type: "string", format: "date-time" },
//                     },
//                   },
//                 },
//               },
//               reviewHistory: {
//                 type: "array",
//                 items: {
//                   type: "object",
//                   properties: {
//                     id: { type: "integer" },
//                     status: {
//                       type: "string",
//                       enum: ["PENDING", "APPROVED", "REJECTED"],
//                     },
//                     rejectionReason: { type: ["string", "null"] },
//                     reviewedAt: {
//                       type: ["string", "null"],
//                       format: "date-time",
//                     },
//                     submittedAt: { type: "string", format: "date-time" },
//                     attachment: {
//                       type: ["object", "null"],
//                       properties: {
//                         id: { type: "integer" },
//                         attachmentName: { type: "string" },
//                         attachmentPath: { type: "string" },
//                         attachmentSize: { type: "integer" },
//                         contentType: { type: ["string", "null"] },
//                         createdAt: { type: "string", format: "date-time" },
//                       },
//                     },
//                   },
//                 },
//               },
//               availableAttachments: {
//                 type: "array",
//                 items: {
//                   type: "object",
//                   properties: {
//                     id: { type: "integer" },
//                     attachmentName: { type: "string" },
//                     attachmentSize: { type: "integer" },
//                     contentType: { type: ["string", "null"] },
//                     createdAt: { type: "string", format: "date-time" },
//                   },
//                 },
//               },
//               canUpload: { type: "boolean" },
//               uploadInstructions: { type: "string" },
//             },
//           },
//         },
//         verificationStatus: { type: ["string", "null"] },
//         organizationVerified: { type: "boolean" },
//         progress: {
//           type: "object",
//           properties: {
//             totalRequired: { type: "integer" },
//             approved: { type: "integer" },
//             rejected: { type: "integer" },
//             pending: { type: "integer" },
//             submitted: { type: "integer" },
//           },
//         },
//         canSubmitVerification: { type: "boolean" },
//         nextAction: { type: "string" },
//       },
//     },
//     400: {
//       type: "object",
//       properties: {
//         error: { type: "string" },
//       },
//     },
//     404: {
//       type: "object",
//       properties: {
//         error: { type: "string" },
//       },
//     },
//     500: {
//       type: "object",
//       properties: {
//         error: { type: "string" },
//         details: { type: "string" },
//       },
//     },
//   },
//   description:
//     "Get required documents for verification with current review status, history, and available attachments",
//   tags: ["organization-verification"],
//   summary: "Get Required Documents",
//   security: [{ bearerAuth: [] }],
// };

export const requiredDocumentsSchema = {
  response: {
    200: {
      type: "object",
      properties: {
        requiredDocuments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              name: { type: "string" },
              description: { type: ["string", "null"] },
              allowedFormats: {
                type: "array",
                items: { type: "string" },
              },
              isRequired: { type: "boolean" },
              displayOrder: { type: "integer" },
              status: {
                type: "string",
                enum: ["NOT_SUBMITTED", "PENDING", "APPROVED", "REJECTED"],
              },
              latestReview: {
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
                },
              },
              allReviews: {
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
                  },
                },
              },
              availableAttachments: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    attachmentName: { type: "string" },
                    attachmentSize: { type: "integer" },
                    contentType: { type: ["string", "null"] },
                    createdAt: { type: "string", format: "date-time" },
                  },
                },
              },
              canUpload: { type: "boolean" },
              uploadInstructions: { type: "string" },
            },
          },
        },
        verificationStatus: {
          type: ["string", "null"],
          enum: ["NOT_STARTED", "PENDING", "APPROVED", "REJECTED", null],
        },
        organizationVerified: { type: "boolean" },
        progress: {
          type: "object",
          properties: {
            totalRequired: { type: "integer" },
            submitted: { type: "integer" },
            approved: { type: "integer" },
            rejected: { type: "integer" },
            pending: { type: "integer" },
            notSubmitted: { type: "integer" },
          },
        },
        nextAction: { type: "string" },
        canUploadAny: { type: "boolean" },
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
        details: { type: "string" },
      },
    },
  },
  description:
    "Get required documents for verification with current review status, history, and available attachments",
  tags: ["organization-verification"],
  summary: "Get Required Documents",
  security: [{ bearerAuth: [] }],
};
