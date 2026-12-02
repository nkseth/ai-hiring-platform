import fp from 'fastify-plugin';
async function checkOrganizationMembership(fastify, options) {

  fastify.decorate('checkUser', async function(request, reply) {

    // If response has already been sent by a previous middleware, skip entirely
    if (reply.sent || reply.raw.headersSent) {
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
          return reply.status(404).send({ 
            success: false,
            error: 'User not found. Please login again.' 
          });
        }
        return;
      }

      // Get organization ID from query parameter or fallback to user's current organization
      const requestedOrgId = request.query.currentOrgId || 0;

      // Only set if we have a valid organization ID
      if (requestedOrgId && parseInt(requestedOrgId) > 0) {
        request.user.currentOrganizationId = parseInt(requestedOrgId);
      }

    } catch (error) {
      console.error('[CHECK-USER-ERROR]', error);
      if (!reply.sent && !reply.raw.headersSent) {
        return reply.status(500).send({ error: 'Failed to verify user' });
      }
    }
  });
}

export default fp(checkOrganizationMembership);