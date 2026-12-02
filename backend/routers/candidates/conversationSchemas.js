// Schemas for conversationRouter endpoints

export const elevenLabsWebhookSchema = {
  headers: {
    type: 'object',
    required: ['elevenlabs-signature'],
    properties: {
      'elevenlabs-signature': { type: 'string' }
    },
    additionalProperties: true
  }
};

export const callInitializeSchema = {
  tags: ['candidates'],
  security: [{ bearerAuth: [] }],
  description: 'Initialize a call with an agent for a candidate. All calls are scheduled after CALLWAITINGTIME seconds.',
  summary: 'Initialize Call with Agent (Scheduled)',

  body: {
    type: 'object',
    required: [],
    properties: {
      agent_id: { type: 'string', description: 'ID of the agent initiating the call' },
      agent_phone_number_id: { type: 'string', description: 'Phone number ID of the agent' }
    }
  },

  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        elevenLabs: { 
          type: ['object', 'null'],
          description: 'ElevenLabs response (null for scheduled calls)'
        },
        call: {
          type: 'object',
          properties: {
            status: { 
              type: 'string',
              enum: ['initializing', 'scheduled'],
              description: 'Call status'
            },
            immediate: { type: 'boolean' },
            scheduledFor: { type: 'string', format: 'date-time' },
            timezone: { type: 'string' }
          }
        },
        attemptId: { type: 'number' },
        scheduling: {
          type: 'object',
          properties: {
            immediate: { type: 'boolean' },
            scheduledFor: { type: 'string' },
            reason: { type: 'string' },
            timezone: { type: 'string' },
            businessHours: { type: 'string' },
            workingDays: { type: 'array', items: { type: 'number' } }
          }
        },
        message: { type: 'string' }
      }
    }
  }
};
