/**
 * Utility functions for formatting user responses consistently across all endpoints
 */

export const checkOrgMembership = (user, currentOrganizationId) => {
  const isMember = user.organizationMembers?.some(
    (org) => org.orgId === currentOrganizationId
  );
  const isMaintainer = user.organizationsAsMaintainer?.some(
    (org) => org.id === currentOrganizationId
  );
  const isCreator = user.organizationsAsCreator?.some(
    (org) => org.id === currentOrganizationId
  );
  return { isMember, isMaintainer, isCreator };
};

/**
 * Format user response consistently across all endpoints
 * @param {Object} user - User object from database
 * @param {Object} options - Additional options for formatting
 * @param {boolean} options.includeAuth - Whether to include auth fields (token, type)
 * @param {string} options.token - JWT token (if includeAuth is true)
 * @param {string} options.message - Success message
 * @param {Object} options.additionalData - Additional data to merge with user object
 * @returns {Object} Formatted response object
 */
export const formatUserResponse = (user, options = {}) => {
  const { includeAuth = false, message = null, additionalData = {} } = options;
  
  // Remove sensitive data
  const { 
    password, 
    resetToken, 
    resetTokenExpiry, 
    tempLoginToken, 
    tempLoginOtp, 
    tempLoginExpiresAt,
    tempOtpAttempts,
    tempTokenAttempts,
    tempTokenLastAttempt,
    ...safeUser 
  } = user;
  
  // Base response
  const response = {
    user: {
      ...safeUser,
      ...additionalData
    }
  };
  
  // Add auth fields if needed
  if (includeAuth && options.token) {
    response.token = options.token;
    response.type = "Bearer";
  }
  
  // Add message if provided
  if (message) {
    response.message = message;
  }
  
  return response;
};

/**
 * Get user with organization details for consistent responses
 * @param {Object} prisma - Prisma client instance
 * @param {number} userId - User ID
 * @returns {Object} User object with organization details
 */
export const getUserWithOrgDetails = async (prisma, userId) => {
  return await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organizationsAsCreator: { select: { id: true } },
      organizationsAsMaintainer: { select: { id: true } },
      organizationMembers: {
        select: {
          orgId: true,
          permission: true,
          organization: {
            select: {
              verified: true,
            },
          },
        },
      },
    },
  });
};

/**
 * Add organization context to user data
 * @param {Object} user - User object with organization relations
 * @returns {Object} Additional data object with org context
 */
export const addOrgContext = (user) => {
  // Find current organization details
  let currentOrg = user?.currentOrganizationId || 0;
  let currOrgVerified = false;
  
  if (currentOrg && user.organizationMembers) {
    const orgMember = user.organizationMembers.find(org => org.orgId === currentOrg);
    if (orgMember && orgMember.organization) {
      currOrgVerified = orgMember.organization.verified;
    }
  }

  // Compute org roles
  const currentOrgRoles = checkOrgMembership(user, currentOrg);

  return {
    currentOrgRoles,
    currentOrgVerified: currOrgVerified,
  };
};
