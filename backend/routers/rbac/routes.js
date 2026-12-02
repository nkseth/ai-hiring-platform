import { RbacService } from '../../services/rbac/index.js';
import {
  createRoleSchema,
  updateRoleSchema,
  assignRoleSchema,
  checkAccessSchema,
  getRolesSchema,
} from './schema.js';
import {
  successWithData,
  successCreated,
  successDeleted,
  successUpdated,
  notFoundError,
  forbiddenError,
  internalServerError,
  paginatedResponse,
} from '../../services/utils/responseHandler.js';

let rbacService;

async function rbacRoutes(fastify, options) {
  rbacService = new RbacService(fastify.prisma);

  // List roles (org-scoped + global)
  fastify.get(
    '/roles',
    {
      schema: getRolesSchema,
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('roles', 'read')],
    },
    async (request, reply) => {
      const orgId = request.user.organizationId;
      const { page = 1, pageSize = 10, includeInactive = false, search = '' } = request.query;

      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);

      try {
        const result = await rbacService.getRoles(Number(orgId), {
          includeGlobal: true,
          includeInactive,
          skip,
          take,
          search,
        });

        return paginatedResponse(reply, {
          data: result.roles,
          total: Number(result.total),
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          message: 'Roles retrieved successfully',
        });
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to fetch roles');
      }
    }
  );

  // Get single role
  fastify.get(
    '/roles/:roleId',
    {
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('roles', 'read')],
    },
    async (request, reply) => {
      const { roleId } = request.params;
      const orgId = request.user.organizationId;

      try {
        const role = await rbacService.getRoleById(Number(roleId));
        if (!role) {
          return notFoundError(reply, 'Role not found');
        }
        // Only allow access to org's own roles or global roles
        if (!role.isGlobal && role.tenantId !== Number(orgId)) {
          return notFoundError(reply, 'Role not found');
        }
        return successWithData(reply, role, 'Role retrieved successfully');
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to fetch role');
      }
    }
  );

  // Create org role
  fastify.post(
    '/roles',
    {
      schema: createRoleSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('roles', 'write'),
      ],
    },
    async (request, reply) => {
      const orgId = request.user.organizationId;

      try {
        const { name, description, permissions } = request.body;
        const role = await rbacService.createRole(Number(orgId), {
          name,
          description,
          permissions,
          isGlobal: false,
        });
        return successCreated(reply, role, 'Role created successfully');
      } catch (err) {
        request.log.error(err);
        if (err.message.includes('already exists')) {
          return forbiddenError(reply, err.message);
        }
        return internalServerError(reply, 'Failed to create role');
      }
    }
  );

  // Update role
  fastify.put(
    '/roles/:roleId',
    {
      schema: updateRoleSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('roles', 'write'),
      ],
    },
    async (request, reply) => {
      const { roleId } = request.params;
      const orgId = request.user.organizationId;

      try {
        // Verify role belongs to this org or is global
        const existingRole = await rbacService.getRoleById(Number(roleId));
        if (!existingRole) {
          return notFoundError(reply, 'Role not found');
        }
        if (!existingRole.isGlobal && existingRole.tenantId !== Number(orgId)) {
          return forbiddenError(reply, 'Role does not belong to this organization');
        }
        if (existingRole.isGlobal) {
          return forbiddenError(reply, 'Cannot modify global roles from org context');
        }

        const { name, description, permissions, isActive } = request.body;

        // Get affected users BEFORE update for cache invalidation
        const affectedUsers = await rbacService.getUsersWithRole(Number(roleId));

        const role = await rbacService.updateRole(Number(roleId), {
          name,
          description,
          permissions,
          isActive,
        });

        // Invalidate caches for all users assigned to this role
        if (fastify.rbacMiddleware && affectedUsers.length > 0) {
          await Promise.all(
            affectedUsers
              .map(({ userId, tenantId }) =>
                tenantId ? fastify.rbacMiddleware.clearUserCache(userId, tenantId) : null
              )
              .filter(Boolean)
          );
        }

        return successUpdated(reply, role, 'Role updated successfully');
      } catch (err) {
        request.log.error(err);
        if (err.message.includes('not found')) {
          return notFoundError(reply, err.message);
        }
        return internalServerError(reply, 'Failed to update role');
      }
    }
  );

  // Delete role
  fastify.delete(
    '/roles/:roleId',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('roles', 'write'),
      ],
    },
    async (request, reply) => {
      const { roleId } = request.params;
      const orgId = request.user.organizationId;

      try {
        // Verify role belongs to this org
        const existingRole = await rbacService.getRoleById(Number(roleId));
        if (!existingRole) {
          return notFoundError(reply, 'Role not found');
        }
        if (!existingRole.isGlobal && existingRole.tenantId !== Number(orgId)) {
          return forbiddenError(reply, 'Role does not belong to this organization');
        }
        if (existingRole.isGlobal) {
          return forbiddenError(reply, 'Cannot delete global roles from org context');
        }

        await rbacService.deleteRole(Number(roleId));
        return successDeleted(reply, 'Role deleted successfully');
      } catch (err) {
        request.log.error(err);
        if (err.message.includes('not found')) {
          return notFoundError(reply, err.message);
        }
        if (err.message.includes('Role is assigned')) {
          return reply.status(409).send({ success: false, error: err.message });
        }
        return internalServerError(reply, 'Failed to delete role');
      }
    }
  );

  // Get user's role assignments in this org
  fastify.get(
    '/users/:userId/roles',
    {
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('roles', 'read')],
    },
    async (request, reply) => {
      const { userId } = request.params;
      const orgId = request.user.organizationId;

      try {
        const roles = await rbacService.getUserRoleAssignments(Number(userId), Number(orgId));
        return successWithData(reply, roles, 'User roles retrieved successfully');
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to fetch user roles');
      }
    }
  );

  // Assign role to user (single role per user per org — replaces existing)
  fastify.post(
    '/users/:userId/roles',
    {
      schema: assignRoleSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('roles', 'write'),
      ],
    },
    async (request, reply) => {
      const { userId } = request.params;
      const { roleId } = request.body;
      const orgId = request.user.organizationId;

      try {
        // Verify target user is a member of this organization
        const membership = await fastify.prisma.organizationMember.findFirst({
          where: {
            orgId: Number(orgId),
            userId: Number(userId),
          },
        });
        if (!membership) {
          return forbiddenError(reply, 'Target user is not a member of this organization');
        }

        // Prevent assigning Creator role unless caller is org creator or platform admin
        const targetRole = await rbacService.getRoleById(Number(roleId));
        if (!targetRole) {
          return notFoundError(reply, 'Role not found');
        }
        if (targetRole.name === 'Creator' && request.user.role !== 'ADMIN') {
          const org = await fastify.prisma.organizations.findUnique({
            where: { id: Number(orgId) },
            select: { createdBy: true },
          });
          if (!org || org.createdBy !== request.user.id) {
            return forbiddenError(reply, 'Only the organization creator or platform admin can assign the Creator role');
          }
        }



        const assignment = await rbacService.assignRole(
          Number(userId),
          Number(roleId),
          request.user.id,
          Number(orgId)
        );

        // Invalidate permission cache for affected user
        if (fastify.rbacMiddleware) {
          fastify.rbacMiddleware.clearUserCache(Number(userId), Number(orgId));
        }

        return successCreated(reply, assignment, 'Role assigned successfully');
      } catch (err) {
        request.log.error(err);
        if (err.message.includes('not found') || err.message.includes('inactive')) {
          return notFoundError(reply, err.message);
        }
        return internalServerError(reply, 'Failed to assign role');
      }
    }
  );

  // Remove role from user
  fastify.delete(
    '/users/:userId/roles/:roleId',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('roles', 'write'),
      ],
    },
    async (request, reply) => {
      const { userId, roleId } = request.params;
      const orgId = request.user.organizationId;

      try {
        await rbacService.removeRole(Number(userId), Number(roleId), Number(orgId));

        // Invalidate permission cache for affected user
        if (fastify.rbacMiddleware) {
          fastify.rbacMiddleware.clearUserCache(Number(userId), Number(orgId));
        }

        return successDeleted(reply, 'Role removed successfully');
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to remove role');
      }
    }
  );

  // Get current user's resolved permissions
  fastify.get(
    '/permissions',
    {
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership],
    },
    async (request, reply) => {
      const orgId = request.user.organizationId;

      try {
        const permissions = await rbacService.getUserPermissions(request.user.id, Number(orgId));
        return successWithData(reply, permissions, 'Permissions retrieved successfully');
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to fetch permissions');
      }
    }
  );

  // Check access for a specific service+action
  fastify.post(
    '/check-access',
    {
      schema: checkAccessSchema,
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership],
    },
    async (request, reply) => {
      const { action, service } = request.body;
      const orgId = request.user.organizationId;

      try {
        const result = await rbacService.checkAccess({
          userId: request.user.id,
          action,
          service,
          tenantId: Number(orgId),
        });

        return successWithData(reply, {
          hasAccess: result.allowed,
          reason: result.reason,
        }, 'Access check completed');
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, 'Failed to check access');
      }
    }
  );
}

export default rbacRoutes;
