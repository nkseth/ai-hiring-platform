export const ACTIONS = {
    READ: 'read',
    WRITE: 'write',
} as const;

export const SCOPES = {
    ALL: 'all',
    OWN: 'own',
} as const;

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
} as const;

export const DEFAULT_ROLE_PERMISSIONS = {
    Creator: {
        description: 'Full access to all features',
        permissions: [
            { service: SERVICES.JOBS, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.JOB_REQUEST, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.ASSESSMENTS, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.BULK_ACTIONS, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.EMAIL_TEMPLATES, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.ORGANIZATION, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.MEMBERS, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.ROLES, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.BILLING, actions: [ACTIONS.READ, ACTIONS.WRITE] },
            { service: SERVICES.HIRING_FLOWS, actions: [ACTIONS.READ, ACTIONS.WRITE] },
        ],
    },
    Maintainer: {
        description: 'Full access to all features except billing',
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
        description: 'Full access to jobs, assessments, hiring flows',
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
} as const;

export const PLATFORM_ADMIN_SERVICES = Object.values(SERVICES);
export const ALL_ACTIONS = Object.values(ACTIONS);

export type ServiceName = typeof SERVICES[keyof typeof SERVICES];
export type ActionName = typeof ACTIONS[keyof typeof ACTIONS];
export type ScopeName = typeof SCOPES[keyof typeof SCOPES];
export type RoleName = keyof typeof DEFAULT_ROLE_PERMISSIONS;

/**
 * Utility function to check if a specific role has permission for a service and action
 */
export function hasPermission(role: string, service: string, action: string): boolean {
    if (!role) return false;

    const roleConfig = DEFAULT_ROLE_PERMISSIONS[role as RoleName];
    if (!roleConfig) return false;

    const permission = roleConfig.permissions.find((p) => p.service === service);
    if (!permission) return false;

    return (permission.actions as readonly string[]).includes(action);
}
