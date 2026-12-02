import fp from 'fastify-plugin';
async function checkAdmin(fastify, options) {

  fastify.decorate('checkAdmin', async function(request, reply) {
    // If response has already been sent by a previous middleware, skip
    if (reply.sent) {
      return;
    }

    try {
      const user = await fastify.prisma.user.findUnique({
        where: {
          id: request.user.id
        }
      });

      if (!user) {
        if (!reply.sent) {
          return reply.status(404).send({ error: 'User not found' });
        }
        return;
      }

      if (user.role !== 'ADMIN') {
        if (!reply.sent) {
          return reply.status(403).send({ error: 'User is not an admin' });
        }
        return;
      }

      // Set organization context for admin user
      request.user.currentOrganizationId = user.currentOrganizationId || 0;
      request.user.role = user.role;

      // Continue to next handler
      return;

    } catch (error) {
      fastify.log.error(error, 'Failed to verify admin role');
      if (!reply.sent) {
        return reply.status(500).send({ error: 'Failed to verify admin role' });
      }
    }
  });
}

export default fp(checkAdmin);