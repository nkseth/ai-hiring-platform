import { z } from 'zod';

/**
 * Schema for triggering a scheduled attempt
 */
export const triggerScheduledAttemptSchema = {
  params: {
    type: 'object',
    properties: {
      attemptId: { type: 'string', pattern: '^[0-9]+$' }
    },
    required: ['attemptId']
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        callDetails: {
          type: 'object',
          properties: {
            attemptId: { type: 'number' },
            candidateId: { type: 'number' },
            jobId: { type: 'number' }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' }
      }
    },
    404: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' }
      }
    }
  },
  description: 'Manually trigger a scheduled screening call attempt',
  tags: ['rescheduling'],
  summary: 'Trigger Scheduled Attempt'
};

/**
 * Schema for listing scheduled attempts
 */
export const listScheduledAttemptsSchema = {
  querystring: {
    type: 'object',
    properties: {
      limit: { type: 'number', minimum: 1, maximum: 100, default: 20 },
      offset: { type: 'number', minimum: 0, default: 0 },
      jobId: { type: 'number' },
      candidateId: { type: 'number' },
      status: { type: 'string', enum: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'FAILED'] }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              candidateId: { type: 'number' },
              jobId: { type: 'number' },
              scheduledAt: { type: 'string' },
              status: { type: 'string' },
              reschedulingReason: { type: 'string' }
            }
          }
        },
        pagination: {
          type: 'object',
          properties: {
            total: { type: 'number' },
            limit: { type: 'number' },
            offset: { type: 'number' },
            hasMore: { type: 'boolean' }
          }
        }
      }
    }
  },
  description: 'List all scheduled screening attempts',
  tags: ['rescheduling'],
  summary: 'List Scheduled Attempts'
};

/**
 * Schema for getting rescheduling analytics
 */
export const reschedulingAnalyticsSchema = {
  querystring: {
    type: 'object',
    properties: {
      startDate: { type: 'string', format: 'date' },
      endDate: { type: 'string', format: 'date' },
      jobId: { type: 'number' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        analytics: {
          type: 'object',
          properties: {
            totalRescheduled: { type: 'number' },
            totalScheduled: { type: 'number' },
            completionRate: { type: 'number' },
            commonReasons: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  reason: { type: 'string' },
                  count: { type: 'number' }
                }
              }
            }
          }
        }
      }
    }
  },
  description: 'Get rescheduling analytics and insights',
  tags: ['rescheduling'],
  summary: 'Rescheduling Analytics'
};
