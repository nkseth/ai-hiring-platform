import {
  getMembersSchema,
  updateMemberPermissionSchema,
  removeMemberSchema,
  changeMaintainerSchema,
} from "./schema.js";
import {
  paginatedResponse,
  successUpdated,
  successDeleted,
  successWithData,
  notFoundError,
  forbiddenError,
  internalServerError,
  validationError
} from "../../services/utils/responseHandler.js";
import { RbacService } from "../../services/rbac/index.js";

async function memberRoutes(fastify, options) {
  // Get all members of an organization
  fastify.get(
    "/",
    {
      schema: getMembersSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('members', 'read'),
      ],
    },
    async (request, reply) => {
      const {
        page = 1,
        pageSize = 10,
        search = "",
        sortBy = "createdAt",
        sortOrder = "desc",
        permission,
        role,
        createdAtFrom,
        createdAtTo,
      } = request.query;

      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const orgId = request.user.organizationId;

      try {
        // Build where clause
        const whereClause = {
          orgId: Number(orgId),
          // Date range filter
          ...((createdAtFrom || createdAtTo) && {
            createdAt: {
              ...(createdAtFrom && { gte: new Date(createdAtFrom) }),
              ...(createdAtTo && { lte: new Date(createdAtTo) }),
            },
          }),
          // Permission filter (convert string to boolean)
          ...(permission && { permission: permission === "true" }),
          // Search in user fields
          ...(search && {
            user: {
              OR: [
                { firstName: { contains: search, mode: "insensitive" } },
                { lastName: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            },
          }),
        };

        const [members, total] = await Promise.all([
          fastify.prisma.organizationMember.findMany({
            skip,
            take: parseInt(pageSize),
            where: whereClause,
            include: {
              user: {
                include: {
                  userRoles: {
                    where: { tenantId: Number(orgId) },
                    include: { role: true },
                    take: 1, // One role per user per org
                  },
                },
              },
              organization: true,
            },
            orderBy: {
              // Handle special case for user fields sorting
              ...(sortBy === "user"
                ? { user: { firstName: sortOrder } }
                : (sortBy.startsWith("first") ||
                    sortBy.startsWith("last") ||
                    sortBy === "email"
                  ? { user: { [sortBy]: sortOrder } }
                  : { [sortBy]: sortOrder })),
            },
          }),
          fastify.prisma.organizationMember.count({ where: whereClause }),
        ]);

        // Add role information and filter by role if specified
        const membersWithRoles = members
          .filter((member) => member.user !== null)
          .map((member) => {
            const memberRole = {
              isMember: true,
              isMaintainer: member.user.id === member.organization.maintainerId,
              isCreator: member.user.id === member.organization.createdBy,
            };

            // Filter by role if specified
            if (role) {
              if (
                (role === "maintainer" && !memberRole.isMaintainer) ||
                (role === "creator" && !memberRole.isCreator) ||
                (role === "member" &&
                  (memberRole.isMaintainer || memberRole.isCreator))
              ) {
                return null;
              }
            }

            // Extract the RBAC role assignment for this org
            const rbacRoleAssignment = member.user.userRoles?.[0];
            const rbacRole = rbacRoleAssignment?.role || null;

            // Determine display role: explicit RBAC role or legacy fallback
            let displayRole = null;
            if (rbacRole) {
              displayRole = {
                id: rbacRole.id,
                name: rbacRole.name,
              };
            } else {
              // Provide a legacy fallback so frontend never shows "No Role"
              const legacyName = memberRole.isCreator
                ? 'Creator'
                : memberRole.isMaintainer
                  ? 'Maintainer'
                  : 'Member';
              displayRole = {
                id: null,
                name: legacyName,
              };
            }

            return {
              ...member,
              userId: member.user.id,
              role: memberRole,
              user: {
                ...member.user,
                userRoles: undefined, // Don't leak raw join data
                rbacRole: displayRole,
              },
            };
          })
          .filter(Boolean);

        return paginatedResponse(reply, {
          data: membersWithRoles,
          total,
          page,
          pageSize,
          message: "Organization members retrieved successfully"
        });
      } catch (err) {
        request.log.error(err);
        return internalServerError(reply, "Failed to fetch organization members");
      }
    }
  );

  // Update member permission
  fastify.put(
    "/:userId/permission",
    {
      schema: updateMemberPermissionSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('members', 'write'),
      ],
    },
    async (request, reply) => {
      const { userId } = request.params;
      const { permission } = request.body;
      const orgId = request.user.organizationId;

      try {
        // Check if user is authorized (maintainer or creator)
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(orgId) },
          select: {
            maintainerId: true,
            createdBy: true,
          },
        });

        if (!organization) {
          return notFoundError(reply, "Organization not found");
        }

        // Only maintainer or creator can update permissions
        if (
          request.user.id !== organization.maintainerId &&
          request.user.id !== organization.createdBy
        ) {
          return forbiddenError(reply, "You are not authorized to update member permissions");
        }

        // Cannot change permissions of maintainer or creator
        if (
          Number(userId) === organization.maintainerId ||
          Number(userId) === organization.createdBy
        ) {
          return forbiddenError(reply, "Cannot change permissions of organization maintainer or creator");
        }

        // Check if member exists
        const member = await fastify.prisma.organizationMember.findFirst({
          where: {
            orgId: Number(orgId),
            userId: Number(userId),
          },
        });

        if (!member) {
          return notFoundError(reply, "Member not found in this organization");
        }

        // Update member permission
        const updatedMember = await fastify.prisma.organizationMember.update({
          where: {
            id: member.id,
          },
          data: {
            permission,
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        });

        return successUpdated(reply, updatedMember, "Member permission updated successfully");
      } catch (err) {
        console.error(err);
        return internalServerError(reply, "Failed to update member permission");
      }
    }
  );

  // Remove member from organization
  fastify.delete(
    "/:userId",
    {
      schema: removeMemberSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('members', 'write'),
      ],
    },
    async (request, reply) => {
      const { userId } = request.params;
      const orgId = request.user.organizationId;

      try {
        // Check if user is authorized (maintainer or creator)
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(orgId) },
          select: {
            maintainerId: true,
            createdBy: true,
          },
        });

        if (!organization) {
          return notFoundError(reply, "Organization not found");
        }

        // Only maintainer or creator can remove members
        if (
          request.user.id !== organization.maintainerId &&
          request.user.id !== organization.createdBy
        ) {
          return forbiddenError(reply, "You are not authorized to remove members");
        }

        // Cannot remove maintainer or creator
        if (
          Number(userId) === organization.maintainerId ||
          Number(userId) === organization.createdBy
        ) {
          return forbiddenError(reply, "Cannot remove organization maintainer or creator");
        }

        // Check if member exists
        const member = await fastify.prisma.organizationMember.findFirst({
          where: {
            orgId: Number(orgId),
            userId: Number(userId),
          },
        });

        if (!member) {
          return notFoundError(reply, "Member not found in this organization");
        }

        // Remove member and clean up RBAC
        await fastify.prisma.$transaction(async (tx) => {
          // Remove RBAC role assignment
          await tx.userRole.deleteMany({
            where: {
              userId: Number(userId),
              tenantId: Number(orgId),
            },
          });

          // Remove org membership
          await tx.organizationMember.delete({
            where: {
              id: member.id,
            },
          });
        });

        // Invalidate RBAC cache for the removed user
        if (fastify.rbacMiddleware) {
          await fastify.rbacMiddleware.clearUserCache(Number(userId), Number(orgId));
        }

        return successDeleted(reply, "Member removed from organization successfully");
      } catch (err) {
        console.error(err);
        return internalServerError(reply, "Failed to remove member from organization");
      }
    }
  );

  // Change organization maintainer
  fastify.put(
    "/change-maintainer/:userId",
    {
      schema: changeMaintainerSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('members', 'write'),
      ],
    },
    async (request, reply) => {
      const { userId } = request.params;
      const orgId = request.user.organizationId;

      try {
        // Check if user is authorized (maintainer or creator)
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(orgId) },
          select: {
            id: true,
            maintainerId: true,
            createdBy: true,
          },
        });

        if (!organization) {
          return notFoundError(reply, "Organization not found");
        }

        // Only maintainer or creator can change maintainer
        if (
          request.user.id !== organization.maintainerId &&
          request.user.id !== organization.createdBy
        ) {
          return forbiddenError(reply, "You are not authorized to change the organization maintainer");
        }

        // If the userId is already the maintainer, swap maintainer and creator
        if (Number(userId) === organization.maintainerId) {
          // Swap maintainer and creator
          const updatedOrg = await fastify.prisma.organizations.update({
            where: { id: Number(orgId) },
            data: {
              maintainerId: organization.createdBy,
            },
          });

          return successWithData(reply, {
            organization: {
              id: updatedOrg.id,
              maintainerId: updatedOrg.maintainerId,
            }
          }, "Organization maintainer and creator swapped successfully");
        }

        // Check if target user exists and is a member of the organization
        const targetMember = await fastify.prisma.organizationMember.findFirst({
          where: {
            orgId: Number(orgId),
            userId: Number(userId),
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        });

        if (!targetMember) {
          return notFoundError(reply, "User is not a member of this organization");
        }

        // Update organization maintainer
        const updatedOrg = await fastify.prisma.organizations.update({
          where: {
            id: Number(orgId),
          },
          data: {
            maintainerId: Number(userId),
          },
        });

        // Sync RBAC: assign Maintainer role to new maintainer
        try {
          const rbacService = new RbacService(fastify.prisma);
          const maintainerRole = await rbacService.getGlobalRoleByName('Maintainer');
          if (maintainerRole) {
            await rbacService.assignRole(
              Number(userId),
              maintainerRole.id,
              request.user.id,
              Number(orgId)
            );
            // Invalidate RBAC cache for new maintainer
            if (fastify.rbacMiddleware) {
              await fastify.rbacMiddleware.clearUserCache(Number(userId), Number(orgId));
            }
          }
        } catch (rbacErr) {
          console.error('[RBAC] Failed to sync maintainer role:', rbacErr);
          // Non-blocking: legacy maintainerId update already applied
        }

        return successWithData(reply, {
          organization: {
            id: updatedOrg.id,
            maintainerId: updatedOrg.maintainerId,
          },
          newMaintainer: targetMember.user,
        }, "Organization maintainer changed successfully");
      } catch (err) {
        console.error(err);
        return internalServerError(reply, "Failed to change organization maintainer");
      }
    }
  );
}

export default memberRoutes;
