// New schemas for candidate progress transitions

// Base response schema for progress operations
const progressOperationResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean' },
    message: { type: 'string' },
    progress: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        jobUserId: { type: 'integer' },
        hiringFlowId: { type: 'integer' },
        status: { type: 'string' },
        currentStageId: { type: 'integer', nullable: true },
        completedAt: { type: 'string', format: 'date-time', nullable: true },
        updatedAt: { type: 'string', format: 'date-time' },
      }
    }
  }
};

// Schema for advancing a candidate to the next stage
export const advanceCandidateStageSchema = {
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
      status: {
        type: 'string',
        enum: ['COMPLETED', 'FAILED', 'REJECTED'],
        default: 'COMPLETED'
      },
      stageScore: { type: 'number', nullable: true },
      feedbackNotes: { type: 'string', nullable: true },
      rejectionReason: { type: 'string', nullable: true },
      autoAdvance: { type: 'boolean', default: true }
    }
  },
  response: {
    200: progressOperationResponseSchema
  },
  description: 'Advance a candidate to the next stage',
  tags: ['candidates', 'progress'],
  security: [{ bearerAuth: [] }]
};

// Schema for advancing within a specific stage
export const advanceSpecificStageSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      stageId: { type: 'integer' }
    },
    required: ['id', 'stageId']
  },
  body: {
    type: 'object',
    properties: {
      status: {
        type: 'string',
        enum: ['COMPLETED', 'FAILED', 'REJECTED'],
        default: 'COMPLETED'
      },
      stageScore: { type: 'number', nullable: true },
      feedbackNotes: { type: 'string', nullable: true },
      rejectionReason: { type: 'string', nullable: true },
      autoAdvance: { type: 'boolean', default: true }
    }
  },
  response: {
    200: progressOperationResponseSchema
  },
  description: 'Advance a candidate within a specific stage',
  tags: ['candidates', 'progress'],
  security: [{ bearerAuth: [] }]
};

// Schema for skipping a stage
export const skipStageSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      stageId: { type: 'integer' }
    },
    required: ['id', 'stageId']
  },
  body: {
    type: 'object',
    properties: {
      skipReason: { type: 'string', nullable: true },
      feedbackNotes: { type: 'string', nullable: true },
      feedbackVisibility: {
        type: 'string',
        enum: ['INTERNAL', 'EXTERNAL', 'ALL'],
        default: 'INTERNAL'
      },
      autoAdvance: { type: 'boolean', default: true }
    }
  },
  response: {
    200: progressOperationResponseSchema
  },
  description: 'Skip a stage in the hiring process',
  tags: ['candidates', 'progress'],
  security: [{ bearerAuth: [] }]
};

// Schema for advancing a level
export const advanceLevelSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      stageId: { type: 'integer' },
      levelId: { type: 'integer' }
    },
    required: ['id', 'stageId', 'levelId']
  },
  body: {
    type: 'object',
    properties: {
      status: {
        type: 'string',
        enum: ['COMPLETED', 'FAILED', 'REJECTED'],
        default: 'COMPLETED'
      },
      score: { type: 'number', nullable: true },
      feedbackNotes: { type: 'string', nullable: true },
      autoAdvance: { type: 'boolean', default: true }
    }
  },
  response: {
    200: progressOperationResponseSchema
  },
  description: 'Advance a level within a stage',
  tags: ['candidates', 'progress'],
  security: [{ bearerAuth: [] }]
};

// Schema for skipping a level
export const skipLevelSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      stageId: { type: 'integer' },
      levelId: { type: 'integer' }
    },
    required: ['id', 'stageId', 'levelId']
  },
  body: {
    type: 'object',
    properties: {
      skipReason: { type: 'string', nullable: true },
      feedbackNotes: { type: 'string', nullable: true },
      feedbackVisibility: {
        type: 'string',
        enum: ['INTERNAL', 'EXTERNAL', 'ALL'],
        default: 'INTERNAL'
      }
    }
  },
  response: {
    200: progressOperationResponseSchema
  },
  description: 'Skip a level in the hiring process',
  tags: ['candidates', 'progress'],
  security: [{ bearerAuth: [] }]
};
