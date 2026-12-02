/**
 * Service for handling audit logging functionality
 */

/**
 * Create an audit log entry
 * @param {object} prisma - Prisma client instance
 * @param {string} action - The action being performed (e.g., "LOGIN", "CREATE_JOB", etc.)
 * @param {string} entityType - Type of entity (e.g., "USER", "JOB", etc.)
 * @param {string} entityId - ID of the entity being audited
 * @param {string} status - Status of the action ("SUCCESS", "FAILURE", etc.)
 * @param {number} userId - ID of the user performing the action (required)
 * @param {number} organizationId - ID of the organization context
 * @param {string} ipAddress - IP address of the request
 * @param {string} userAgent - User agent string from the request
 * @param {object} details - Additional details about the action
 * @param {string} errorMessage - Error message if status is FAILURE
 */
async function createAuditLog(prisma, {
    action,
    entityType,
    entityId,
    status,
    userId,
    organizationId,
    ipAddress,
    userAgent,
    details,
    errorMessage = null
}) {
    try {
        // Ensure userId is provided for audit logs
        if (!userId) {
            throw new Error('userId is required for audit logs. Use createSecurityLog for anonymous events.');
        }

        // Sanitize details to handle any undefined or null values
        const sanitizedDetails = details ? JSON.parse(JSON.stringify(details)) : null;

        await prisma.auditLog.create({
            data: {
                action,
                entityType,
                entityId: entityId ? String(entityId) : null,
                status,
                userId,
                organizationId,
                ipAddress: ipAddress?.substring(0, 45) || null, // Limit IP address length
                userAgent: userAgent?.substring(0, 500) || null, // Limit user agent length
                details: sanitizedDetails,
                errorMessage: errorMessage?.substring(0, 1000) || null // Limit error message length
            }
        });
    } catch (error) {
        // Log error but don't throw - audit logging should not break main functionality
        console.error('Failed to create audit log:', error);
    }
}

/**
 * Create a security log entry for anonymous events (failed logins, suspicious activity, etc.)
 * @param {object} prisma - Prisma client instance
 * @param {string} action - The action being performed (e.g., "LOGIN_FAILED", "SUSPICIOUS_ACTIVITY", etc.)
 * @param {string} entityType - Type of entity (e.g., "USER", "SYSTEM", etc.)
 * @param {string} entityId - ID of the entity being audited (could be email, IP, etc.)
 * @param {string} status - Status of the action ("SUCCESS", "FAILURE", "WARNING", etc.)
 * @param {string} ipAddress - IP address of the request
 * @param {string} userAgent - User agent string from the request
 * @param {object} details - Additional details about the action
 * @param {string} errorMessage - Error message if status is FAILURE
 * @param {string} severity - Severity level (LOW, MEDIUM, HIGH, CRITICAL)
 */
async function createSecurityLog(prisma, {
    action,
    entityType,
    entityId,
    status,
    ipAddress,
    userAgent,
    details,
    errorMessage = null,
    severity = 'LOW'
}) {
    try {
        // Sanitize details to handle any undefined or null values
        const sanitizedDetails = details ? JSON.parse(JSON.stringify(details)) : null;

        await prisma.securityLog.create({
            data: {
                action,
                entityType,
                entityId: entityId ? String(entityId) : null,
                status,
                ipAddress: ipAddress?.substring(0, 45) || null, // Limit IP address length
                userAgent: userAgent?.substring(0, 500) || null, // Limit user agent length
                details: sanitizedDetails,
                errorMessage: errorMessage?.substring(0, 1000) || null, // Limit error message length
                severity
            }
        });
    } catch (error) {
        // Log error but don't throw - security logging should not break main functionality
        console.error('Failed to create security log:', error);
    }
}

/**
 * Create login/logout audit entry
 */
async function createAuthAuditLog(prisma, {
    action,
    userId,
    ipAddress,
    userAgent,
    success = true,
    failureReason = null,
    organizationId = null
}) {
    try {
        if (userId) {
            // User exists - use regular audit log
            const auditData = {
                action,
                entityType: 'USER',
                entityId: String(userId),
                status: success ? 'SUCCESS' : 'FAILURE',
                userId,
                organizationId,
                ipAddress,
                userAgent,
                details: {
                    success,
                    failureReason,
                    timestamp: new Date().toISOString()
                },
                errorMessage: success ? null : failureReason
            };

            await createAuditLog(prisma, auditData);
        } else {
            // User doesn't exist or anonymous action - use security log
            const securityData = {
                action: action === 'LOGIN' ? 'LOGIN_FAILED' : action,
                entityType: 'USER',
                entityId: null, // No valid user ID
                status: success ? 'SUCCESS' : 'FAILURE',
                ipAddress,
                userAgent,
                details: {
                    success,
                    failureReason,
                    timestamp: new Date().toISOString(),
                    attemptedAction: action
                },
                errorMessage: success ? null : failureReason,
                severity: success ? 'LOW' : 'MEDIUM' // Failed anonymous login attempts are medium severity
            };

            await createSecurityLog(prisma, securityData);
        }
    } catch (error) {
        console.error('Failed to create auth audit log:', error);
    }
}

/**
 * Helper to get request metadata for audit logs
 */
function getRequestMetadata(request) {
    return {
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
        userId: request.user?.id,
        organizationId: request.user?.organizationId
    };
}

/**
 * Create job-related audit entry
 */
async function createJobAuditLog(prisma, {
    action,
    jobId,
    userId,
    organizationId,
    ipAddress,
    userAgent,
    details = null,
    success = true,
    errorMessage = null
}) {
    await createAuditLog(prisma, {
        action,
        entityType: 'JOB',
        entityId: jobId,
        status: success ? 'SUCCESS' : 'FAILURE',
        userId,
        organizationId,
        ipAddress,
        userAgent,
        details,
        errorMessage
    });
}

/**
 * Create organization-related audit entry
 */
async function createOrganizationAuditLog(prisma, {
    action,
    organizationId,
    userId,
    ipAddress,
    userAgent,
    details = null,
    success = true,
    errorMessage = null
}) {
    await createAuditLog(prisma, {
        action,
        entityType: 'ORGANIZATION',
        entityId: organizationId,
        status: success ? 'SUCCESS' : 'FAILURE',
        userId,
        organizationId,
        ipAddress,
        userAgent,
        details,
        errorMessage
    });
}

/**
 * Create user-related audit entry
 */
async function createUserAuditLog(prisma, {
    action,
    targetUserId,
    userId,
    organizationId,
    ipAddress,
    userAgent,
    details = null,
    success = true,
    errorMessage = null
}) {
    await createAuditLog(prisma, {
        action,
        entityType: 'USER',
        entityId: targetUserId,
        status: success ? 'SUCCESS' : 'FAILURE',
        userId,
        organizationId,
        ipAddress,
        userAgent,
        details,
        errorMessage
    });
}

/**
 * Create candidate-related audit entry
 */
async function createCandidateAuditLog(prisma, {
    action,
    candidateId,
    userId,
    organizationId,
    ipAddress,
    userAgent,
    details = null,
    success = true,
    errorMessage = null
}) {
    await createAuditLog(prisma, {
        action,
        entityType: 'CANDIDATE',
        entityId: candidateId,
        status: success ? 'SUCCESS' : 'FAILURE',
        userId,
        organizationId,
        ipAddress,
        userAgent,
        details,
        errorMessage
    });
}

export {
    createAuditLog,
    createSecurityLog,
    createAuthAuditLog,
    createJobAuditLog,
    createOrganizationAuditLog,
    createUserAuditLog,
    createCandidateAuditLog,
    getRequestMetadata
};
