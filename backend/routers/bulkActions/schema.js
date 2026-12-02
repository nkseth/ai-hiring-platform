/**
 * Bulk Actions - JSON Schema Definitions
 * Fastify JSON schema validation for all bulk action endpoints.
 */

export const createBulkActionSchema = {
  body: {
    type: 'object',
    required: ['name', 'jobId', 'actionType', 'actionConfig'],
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      jobId: { type: 'integer' },
      actionType: {
        type: 'string',
        enum: [
          'ADVANCE_STAGE',
          'SEND_NOTIFICATION',
          'SCHEDULE_SCREENING_CALL',
          'CANCEL_SCREENING_CALL',
          'RESCHEDULE_SCREENING_CALL',
          'SCHEDULE_INTERVIEW',
          'ADD_TO_ASSESSMENT',
          'EXPORT_DATA',
          'ARCHIVE_CANDIDATES',
        ],
      },
      candidateIds: {
        type: 'array',
        items: { type: 'integer' },
        default: [],
      },
      filterCriteria: {
        type: 'object',
        nullable: true,
        properties: {
          currentStage: { type: 'string' },
          stageStatus: { type: 'string' },
          stageScoreMin: { type: 'number' },
          stageScoreMax: { type: 'number' },
          appliedAfter: { type: 'string', format: 'date-time' },
          appliedBefore: { type: 'string', format: 'date-time' },
          hasPhone: { type: 'boolean' },
          hasEmail: { type: 'boolean' },
          hasAssessment: { type: 'boolean' },
        },
        additionalProperties: false,
      },
      actionConfig: { type: 'object' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        status: { type: 'string' },
        totalCount: { type: 'integer' },
        bullJobId: { type: 'string', nullable: true },
        jobId: { type: 'integer' },
        jobTitle: { type: 'string', nullable: true },
      },
    },
  },
};

export const getBulkActionSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        name: { type: 'string' },
        actionType: { type: 'string' },
        status: { type: 'string' },
        totalCount: { type: 'integer' },
        processedCount: { type: 'integer' },
        successCount: { type: 'integer' },
        failedCount: { type: 'integer' },
        progress: { type: 'number' },
        startedAt: { type: 'string', nullable: true },
        completedAt: { type: 'string', nullable: true },
        createdAt: { type: 'string' },
        errors: { type: 'array', nullable: true },
        job: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            title: { type: 'string', nullable: true },
          },
        },
        creator: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
          },
        },
      },
    },
  },
};

export const listBulkActionsSchema = {
  querystring: {
    type: 'object',
    properties: {
      jobId: { type: 'integer' },
      status: {
        type: 'string',
        enum: ['PENDING', 'QUEUED', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'CANCELLED'],
      },
      actionType: {
        type: 'string',
        enum: [
          'ADVANCE_STAGE',
          'SEND_NOTIFICATION',
          'SCHEDULE_SCREENING_CALL',
          'CANCEL_SCREENING_CALL',
          'RESCHEDULE_SCREENING_CALL',
          'SCHEDULE_INTERVIEW',
          'ADD_TO_ASSESSMENT',
          'EXPORT_DATA',
          'ARCHIVE_CANDIDATES',
        ],
      },
      search: { type: 'string', description: 'Search by bulk action name or job title' },
      page: { type: 'integer', minimum: 1, default: 1 },
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              name: { type: 'string' },
              actionType: { type: 'string' },
              status: { type: 'string' },
              totalCount: { type: 'integer' },
              processedCount: { type: 'integer' },
              successCount: { type: 'integer' },
              failedCount: { type: 'integer' },
              progress: { type: 'number' },
              createdAt: { type: 'string' },
              jobId: { type: 'integer' },
              jobTitle: { type: 'string', nullable: true },
              creator: {
                type: 'object',
                properties: {
                  id: { type: 'integer' },
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                },
              },
            },
          },
        },
        total: { type: 'integer' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
        totalPages: { type: 'integer' },
      },
    },
  },
};

export const cancelBulkActionSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        status: { type: 'string' },
      },
    },
  },
};

export const previewBulkActionSchema = {
  body: {
    type: 'object',
    required: ['jobId', 'actionType'],
    properties: {
      jobId: { type: 'integer' },
      actionType: {
        type: 'string',
        enum: [
          'ADVANCE_STAGE',
          'SEND_NOTIFICATION',
          'SCHEDULE_SCREENING_CALL',
          'CANCEL_SCREENING_CALL',
          'RESCHEDULE_SCREENING_CALL',
          'SCHEDULE_INTERVIEW',
          'ADD_TO_ASSESSMENT',
          'EXPORT_DATA',
          'ARCHIVE_CANDIDATES',
        ],
      },
      candidateIds: {
        type: 'array',
        items: { type: 'integer' },
        default: [],
      },
      filterCriteria: {
        type: 'object',
        nullable: true,
      },
      actionConfig: {
        type: 'object',
        nullable: true,
      },
    },
  },
};
