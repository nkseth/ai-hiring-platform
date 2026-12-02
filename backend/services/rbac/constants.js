export const ACTIONS = {
  READ: 'read',
  WRITE: 'write',
};

export const SCOPES = {
  ALL: 'all',
  OWN: 'own',
};

export const CRUD_ACTIONS = ['create', 'read', 'update', 'delete'];

export const SERVICES = {
  JOBS: 'jobs',
  JOB_REQUEST: 'job-request',
  ASSESSMENTS: 'assessments',
  BULK_ACTIONS: 'bulk-actions',
  EMAIL_TEMPLATES: 'email-templates',
  ORGANIZATION: 'organization',
  MEMBERS: 'members',
  ROLES: 'roles',
  BILLING: 'billing',
  HIRING_FLOWS: 'hiring-flows',
};

export const DEFAULT_ROLE_PERMISSIONS = {
  Creator: {
    description: 'Full access to all features',
    permissions: [
      { service: SERVICES.JOBS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.JOB_REQUEST, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.ASSESSMENTS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.BULK_ACTIONS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.EMAIL_TEMPLATES, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.ORGANIZATION, actions: [ACTIONS.READ, ACTIONS.WRITE] },
      { service: SERVICES.MEMBERS, actions: [ACTIONS.READ, ACTIONS.WRITE] },
      { service: SERVICES.ROLES, actions: [ACTIONS.READ, ACTIONS.WRITE] },
      { service: SERVICES.BILLING, actions: [ACTIONS.READ, ACTIONS.WRITE] },
      { service: SERVICES.HIRING_FLOWS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
    ],
  },
  Maintainer: {
    description: 'Full access except org settings and billing write',
    permissions: [
      { service: SERVICES.JOBS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.JOB_REQUEST, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.ASSESSMENTS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.BULK_ACTIONS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.EMAIL_TEMPLATES, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.ORGANIZATION, actions: [ACTIONS.READ] },
      { service: SERVICES.MEMBERS, actions: [ACTIONS.READ, ACTIONS.WRITE] },
      { service: SERVICES.ROLES, actions: [ACTIONS.READ, ACTIONS.WRITE] },
      { service: SERVICES.BILLING, actions: [ACTIONS.READ] },
      { service: SERVICES.HIRING_FLOWS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
    ],
  },
  Recruiter: {
    description: 'Full access to hiring workflows',
    permissions: [
      { service: SERVICES.JOBS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.JOB_REQUEST, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.ASSESSMENTS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.BULK_ACTIONS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.EMAIL_TEMPLATES, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
      { service: SERVICES.HIRING_FLOWS, actions: [ACTIONS.READ, ACTIONS.WRITE], scope: SCOPES.ALL },
    ],
  },
  Member: {
    description: 'Basic read access to hiring features',
    permissions: [
      { service: SERVICES.JOBS, actions: [ACTIONS.READ], scope: SCOPES.OWN },
      { service: SERVICES.JOB_REQUEST, actions: [ACTIONS.READ], scope: SCOPES.OWN },
      { service: SERVICES.ASSESSMENTS, actions: [ACTIONS.READ], scope: SCOPES.OWN },
      { service: SERVICES.ORGANIZATION, actions: [ACTIONS.READ] },
      { service: SERVICES.MEMBERS, actions: [ACTIONS.READ] },
    ],
  },
  Viewer: {
    description: 'Read-only access to jobs',
    permissions: [
      { service: SERVICES.JOBS, actions: [ACTIONS.READ], scope: SCOPES.OWN },
      { service: SERVICES.JOB_REQUEST, actions: [ACTIONS.READ], scope: SCOPES.OWN },
    ],
  },
};

// Legacy role -> default RBAC mapping (for users without explicit RBAC roles)
export const LEGACY_ROLE_MAPPING = {
  creator: 'Creator',
  maintainer: 'Maintainer',
  member: 'Member',
};

// Default role name assigned to new members when no role is specified
export const DEFAULT_MEMBER_ROLE = 'Member';

export const PLATFORM_ADMIN_SERVICES = Object.values(SERVICES);
export const ALL_ACTIONS = Object.values(ACTIONS);
export const ALL_SCOPES = Object.values(SCOPES);
