import { RbacService } from '../../services/rbac/index.js';
import {
  createRoleSchema,
  updateRoleSchema,
} from '../rbac/schema.js';
import {
  successWithData,
  successCreated,
  successDeleted,
  successUpdated,
  notFoundError,
  internalServerError,
} from '../../services/utils/responseHandler.js';

let rbacService;

async function adminRbacRoutes(fastify, options) {
  rbacService = new RbacService(fastify.prisma);

  // List all global roles
  fastify.get(
    '/roles',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const roles = await rbacService.getGlobalRoles({ includeInactive: true });
        return successWithData(reply, roles, 'Global roles retrieved successfully');
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to fetch global roles');
      }
    }
  );

  // Get single global role
  fastify.get(
    '/roles/:roleId',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { roleId } = request.params;

      try {
        const role = await rbacService.getRoleById(Number(roleId));
        if (!role) {
          return notFoundError(reply, 'Role not found');
        }
        return successWithData(reply, role, 'Role retrieved successfully');
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to fetch role');
      }
    }
  );

  // Create global role
  fastify.post(
    '/roles',
    {
      schema: createRoleSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { name, description, permissions } = request.body;
        const role = await rbacService.createRole(null, {
          name,
          description,
          permissions,
          isGlobal: true,
        });
        return successCreated(reply, role, 'Global role created successfully');
      } catch (err) {
        request.log.error(err);
        if (err.message.includes('already exists')) {
          return forbiddenError(reply, err.message);
        }
        return internalServerError(reply, 'Failed to create global role');
      }
    }
  );

  // Update global role
  fastify.put(
    '/roles/:roleId',
    {
      schema: updateRoleSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { roleId } = request.params;

      try {
        const { name, description, permissions, isActive } = request.body;

        // Get affected users BEFORE update for cache invalidation
        const affectedUsers = await rbacService.getUsersWithRole(Number(roleId));

        const role = await rbacService.updateRole(Number(roleId), {
          name,
          description,
          permissions,
          isActive,
        });

        // Invalidate caches for all affected users
        if (fastify.rbacMiddleware && affectedUsers.length > 0) {
          await Promise.all(
            affectedUsers.map(({ userId, tenantId }) =>
              tenantId ? fastify.rbacMiddleware.clearUserCache(userId, tenantId) : null
            ).filter(Boolean)
          );
        }

        return successUpdated(reply, role, 'Global role updated successfully');
      } catch (err) {
        request.log.error(err);
        if (err.message.includes('not found')) {
          return notFoundError(reply, err.message);
        }
        return internalServerError(reply, 'Failed to update global role');
      }
    }
  );

  // Delete global role
  fastify.delete(
    '/roles/:roleId',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { roleId } = request.params;

      try {
        // Get affected users BEFORE delete for cache invalidation
        const affectedUsers = await rbacService.getUsersWithRole(Number(roleId));

        await rbacService.deleteRole(Number(roleId));

        // Invalidate caches for all affected users
        if (fastify.rbacMiddleware && affectedUsers.length > 0) {
          await Promise.all(
            affectedUsers.map(({ userId, tenantId }) =>
              tenantId ? fastify.rbacMiddleware.clearUserCache(userId, tenantId) : null
            ).filter(Boolean)
          );
        }

        return successDeleted(reply, 'Global role deleted successfully');
      } catch (err) {
        request.log.error(err);
        if (err.message.includes('not found')) {
          return notFoundError(reply, err.message);
        }
        if (err.message.includes('Role is assigned')) {
          return reply.status(409).send({ success: false, error: err.message });
        }
        return internalServerError(reply, 'Failed to delete global role');
      }
    }
  );

  // Seed default global roles
  fastify.post(
    '/roles/seed',
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const roles = await rbacService.seedDefaultRoles();
        return successWithData(reply, roles, 'Default global roles seeded successfully');
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to seed roles');
      }
    }
  );
}

export default adminRbacRoutes;
