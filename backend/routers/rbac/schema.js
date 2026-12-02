import { SERVICES } from '../../services/rbac/constants.js';

const SERVICE_ENUM = Object.values(SERVICES);

export const getRolesSchema = {
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      pageSize: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
      includeInactive: { type: 'boolean', default: false },
      search: { type: 'string', default: '' },
    },
  },
};

export const createRoleSchema = {
  body: {
    type: 'object',
    required: ['name', 'permissions'],
    properties: {
      name: { type: 'string', maxLength: 100 },
      description: { type: 'string' },
      permissions: {
        type: 'array',
        items: {
          type: 'object',
          required: ['service', 'actions'],
          properties: {
            service: { type: 'string', enum: SERVICE_ENUM },
            actions: { type: 'array', items: { type: 'string', enum: ['read', 'write'] } },
            scope: { type: 'string', enum: ['all', 'own'], default: 'own' },
          },
        },
      },
    },
  },
};

export const updateRoleSchema = {
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', maxLength: 100 },
      description: { type: 'string' },
      permissions: {
        type: 'array',
        items: {
          type: 'object',
          required: ['service', 'actions'],
          properties: {
            service: { type: 'string', enum: SERVICE_ENUM },
            actions: { type: 'array', items: { type: 'string', enum: ['read', 'write'] } },
            scope: { type: 'string', enum: ['all', 'own'], default: 'own' },
          },
        },
      },
      isActive: { type: 'boolean' },
    },
  },
};

export const assignRoleSchema = {
  body: {
    type: 'object',
    required: ['roleId'],
    properties: {
      roleId: { type: 'integer' },
    },
  },
};

export const checkAccessSchema = {
  body: {
    type: 'object',
    required: ['action', 'service'],
    properties: {
      action: { type: 'string', enum: ['read', 'write'] },
      service: { type: 'string', enum: SERVICE_ENUM },
    },
  },
};
