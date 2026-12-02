import fp from 'fastify-plugin';

// Utility function to check organization membership and roles
export function checkOrgMembership(userWithOrgs, organizationId) {
  if (!userWithOrgs || !userWithOrgs.organizationMembers) {
    return {
      isCreator: false,
      isMaintainer: false,
      isMember: false,
    };
  }

  const membership = userWithOrgs.organizationMembers.find(
    (member) => member.orgId === organizationId
  );

  if (!membership) {
    return {
      isCreator: false,
      isMaintainer: false,
      isMember: false,
    };
  }

  // Check if user is creator or maintainer through organization relations
  const organization = membership.organization;
  
  return {
    isCreator: organization ? Number(userWithOrgs.id) === Number(organization.createdBy) : false,
    isMaintainer: organization ? Number(userWithOrgs.id) === Number(organization.maintainerId) : false,
    isMember: membership.permission === true,
  };
}

// Fastify plugin for organization membership middleware
async function checkOrganizationMembership(fastify, options) {
  fastify.decorate('checkOrganizationMembership', async function(request, reply) {
    // Skip organization membership check for OPTIONS requests
    if (request.method === 'OPTIONS') {
      return;
    }

    // If response has already been sent by a previous middleware, skip
    if (reply.sent) {
      return;
    }
    
    // Additional check: if reply is in the process of being sent, skip
    if (reply.raw.headersSent) {
      return;
    }

    // Check if user is authenticated - if no user object, auth middleware failed
    if (!request.user || !request.user.id) {
      // Don't send another response if auth middleware already handled this
      if (!reply.sent && !reply.raw.headersSent) {
        return reply.status(401).send({ 
          success: false,
          error: 'Authentication required. Please login to access this resource.' 
        });
      }
      return;
    }

    try {
      const user = await fastify.prisma.user.findUnique({
        where: {
          id: request.user.id
        }
      });

      if (!user) {
        if (!reply.sent && !reply.raw.headersSent) {
          return reply.status(401).send({ 
            success: false,
            error: 'User not found. Please login again.' 
          });
        }
        return;
      }
      
      // Get organization ID from query parameter or fallback to user's current organization
      const requestedOrgId = request.query.currentOrgId || user.currentOrganizationId;
      
      if (!requestedOrgId || requestedOrgId === 0) {
        if (!reply.sent && !reply.raw.headersSent) {
          return reply.status(400).send({ 
            error: 'Organization ID is required. Please provide currentOrgId in query parameters or set a current organization in your profile.' 
          });
        }
        return;
      }

      // Validate that the organization ID is a valid integer
      const organizationId = parseInt(requestedOrgId);
      if (isNaN(organizationId) || organizationId <= 0) {
        if (!reply.sent && !reply.raw.headersSent) {
          return reply.status(400).send({ 
            error: 'Invalid organization ID. Please provide a valid numeric organization ID.' 
          });
        }
        return;
      }
      
      // Get organization details to check if user is creator, maintainer, or member
      const organization = await fastify.prisma.organizations.findUnique({
        where: { 
          id: organizationId,
          OR: [
            {
              createdBy: request.user.id
            },
            {
              maintainerId: request.user.id
            },
            {
              members: {
                some: {
                  userId: request.user.id,
                  permission: true
                }
              }
            }
          ]
        },
        select: {
          id: true,
          createdBy: true,
          maintainerId: true
        }
      });
      
      if (!organization) {
        if (!reply.sent && !reply.raw.headersSent) {
          return reply.status(403).send({ 
            error: 'Access denied. You are not a member of this organization or the organization does not exist.' 
          });
        }
        return;
      }
      
      // Set the validated organization ID in the request object
      request.user.organizationId = organization.id;
      request.user.currentOrganizationId = organization.id;
      request.user.organization = organization;
    
      
      // Add user role flags to the request object
      request.userRoles = {
        isCreator: Number(request.user.id) === Number(organization.createdBy),
        isMaintainer: Number(request.user.id) === Number(organization.maintainerId),
        isMember: true // If they passed the membership check, they're at least a member
      };

    } catch (error) {
      console.error('Organization membership validation error:', error);
      if (!reply.sent && !reply.raw.headersSent) {
        return reply.status(500).send({ 
          success: false,
          error: 'Failed to verify organization membership. Please try again.' 
        });
      }
    }
  });
}

export default fp(checkOrganizationMembership);