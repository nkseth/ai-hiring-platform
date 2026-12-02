import { ACTIONS, CRUD_ACTIONS, SERVICES, SCOPES, PLATFORM_ADMIN_SERVICES, DEFAULT_ROLE_PERMISSIONS, LEGACY_ROLE_MAPPING, DEFAULT_MEMBER_ROLE } from './constants.js';

class RbacService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  resolveActions(permissionActions) {
    const resolved = new Set();
    for (const action of permissionActions) {
      if (action === ACTIONS.WRITE) {
        CRUD_ACTIONS.forEach(crud => resolved.add(crud));
      } else {
        resolved.add(action);
      }
    }
    return Array.from(resolved);
  }

  hasPermission(permission, action) {
    const resolvedActions = this.resolveActions(permission.actions || []);
    return resolvedActions.includes(action);
  }

  /**
   * Check if user has access to a service+action.
   * Resolution order:
   *   1. ADMIN → full access
   *   2. Creator → full access (cannot be restricted)
   *   3. OrganizationMember.permission = false → deny all (kill switch)
   *   4. Has RBAC role → use role permissions
   *   5. No RBAC role → auto-map from legacy role (maintainer/member)
   */
  async checkAccess({ userId, action, service, tenantId }) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        currentOrganizationId: true,
      },
    });

    if (!user) {
      return { allowed: false, reason: 'User not found' };
    }

    const organizationId = tenantId || user.currentOrganizationId;

    if (!organizationId) {
      return { allowed: false, reason: 'No organization context' };
    }

    // 1. Platform admin bypasses ALL checks
    if (user.role === 'ADMIN') {
      return { allowed: true, reason: 'Platform admin' };
    }

    // 2. Creator bypasses ALL checks (cannot be restricted, even by kill switch)
    const isCreator = await this.isOrgCreator(userId, organizationId);
    if (isCreator) {
      return { allowed: true, reason: 'Org creator' };
    }

    // 3. Check kill switch (OrganizationMember.permission)
    const membershipAllowed = await this.isMemberPermissionGranted(userId, organizationId);
    if (!membershipAllowed) {
      return { allowed: false, reason: 'Member permission restricted' };
    }

    // 4. Check explicit RBAC role
    const userRoles = await this.getUserRoles(userId, organizationId);

    if (userRoles.length > 0) {
      for (const role of userRoles) {
        const permissions = role.permissions || [];
        const servicePermission = permissions.find(p => p.service === service);
        if (servicePermission && this.hasPermission(servicePermission, action)) {
          return { allowed: true, reason: `Role: ${role.name}` };
        }
      }
      return { allowed: false, reason: 'No matching permission in assigned role' };
    }

    // 5. No RBAC role → auto-map from legacy role
    const legacyPermissions = await this.getLegacyMappedPermissions(userId, organizationId);
    const servicePermission = legacyPermissions.find(p => p.service === service);
    if (servicePermission && this.hasPermission(servicePermission, action)) {
      return { allowed: true, reason: 'Legacy role auto-mapped' };
    }

    return { allowed: false, reason: 'No matching permission' };
  }

  /**
   * FIX #1: Only Creator bypasses, NOT Maintainer.
   * Maintainer should respect RBAC if assigned.
   */
  async isOrgCreator(userId, organizationId) {
    const organization = await this.prisma.organizations.findFirst({
      where: {
        id: organizationId,
        createdBy: userId,
      },
      select: { id: true },
    });
    return !!organization;
  }

  /**
   * FIX #2: Check OrganizationMember.permission kill switch
   */
  async isMemberPermissionGranted(userId, organizationId) {
    const membership = await this.prisma.organizationMember.findFirst({
      where: {
        userId,
        orgId: organizationId,
      },
      select: { permission: true },
    });

    // If no membership record found, user might be creator (not necessarily a member row)
    // Creator/maintainer might not have a membership record, so allow them through
    if (!membership) {
      return true;
    }

    return membership.permission === true;
  }

  /**
   * FIX #3: Legacy fallback for users without RBAC roles.
   * Maps isMaintainer → Maintainer defaults, isMember → Viewer defaults.
   */
  async getLegacyMappedPermissions(userId, organizationId) {
    const organization = await this.prisma.organizations.findUnique({
      where: { id: organizationId },
      select: { createdBy: true, maintainerId: true },
    });

    if (!organization) return [];

    let legacyRole;
    if (Number(userId) === Number(organization.createdBy)) {
      legacyRole = LEGACY_ROLE_MAPPING.creator;
    } else if (Number(userId) === Number(organization.maintainerId)) {
      legacyRole = LEGACY_ROLE_MAPPING.maintainer;
    } else {
      legacyRole = LEGACY_ROLE_MAPPING.member;
    }

    const roleConfig = DEFAULT_ROLE_PERMISSIONS[legacyRole];
    return roleConfig ? roleConfig.permissions : [];
  }

  async getUserRoles(userId, tenantId) {
    const userRoles = await this.prisma.userRole.findMany({
      where: {
        userId,
        tenantId,  // Scope to this org's assignment only (prevents cross-tenant leak)
        role: { isActive: true },
      },
      include: {
        role: true,
      },
    });

    return userRoles.map(ur => ur.role);
  }

  /**
   * Get resolved permissions for a user.
   * Same resolution order as checkAccess.
   */
  async getUserPermissions(userId, tenantId) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        currentOrganizationId: true,
      },
    });

    if (!user) return [];

    const organizationId = tenantId || user.currentOrganizationId;
    if (!organizationId) return [];

    // 1. Platform admin → all permissions
    if (user.role === 'ADMIN') {
      return PLATFORM_ADMIN_SERVICES.map(service => ({
        service,
        actions: Object.values(ACTIONS),
        scope: SCOPES.ALL,
      }));
    }

    // 2. Creator → all permissions (cannot be restricted, even by kill switch)
    const isCreator = await this.isOrgCreator(userId, organizationId);
    if (isCreator) {
      return PLATFORM_ADMIN_SERVICES.map(service => ({
        service,
        actions: Object.values(ACTIONS),
        scope: SCOPES.ALL,
      }));
    }

    // 3. Kill switch check
    const membershipAllowed = await this.isMemberPermissionGranted(userId, organizationId);
    if (!membershipAllowed) {
      return [];
    }

    // 4. Check explicit RBAC roles
    const roles = await this.getUserRoles(userId, organizationId);

    if (roles.length > 0) {
      const permissionsMap = new Map();
      for (const role of roles) {
        const perms = role.permissions || [];
        for (const perm of perms) {
          const key = perm.service;
          if (!permissionsMap.has(key)) {
            permissionsMap.set(key, { actions: new Set(), scope: perm.scope || SCOPES.OWN });
          }
          const entry = permissionsMap.get(key);
          for (const action of (perm.actions || [])) {
            entry.actions.add(action);
          }
          // 'all' scope wins over 'own'
          if (perm.scope === SCOPES.ALL) {
            entry.scope = SCOPES.ALL;
          }
        }
      }
      return Array.from(permissionsMap.entries()).map(([service, { actions, scope }]) => ({
        service,
        actions: Array.from(actions),
        scope,
      }));
    }

    // 5. No RBAC role → auto-map from legacy
    return this.getLegacyMappedPermissions(userId, organizationId);
  }

  async createRole(tenantId, { name, description, permissions, isGlobal = false }) {
    const whereClause = isGlobal
      ? { name }
      : { tenantId, name };

    const existingRole = await this.prisma.role.findFirst({
      where: whereClause,
    });

    if (existingRole) {
      throw new Error('Role with this name already exists');
    }

    return this.prisma.role.create({
      data: {
        tenantId: isGlobal ? null : tenantId,
        name,
        description,
        permissions,
        isGlobal,
      },
    });
  }

  async updateRole(roleId, { name, description, permissions, isActive }) {
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new Error('Role not found');
    }

    return this.prisma.role.update({
      where: { id: roleId },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(permissions && { permissions }),
        ...(isActive !== undefined && { isActive }),
      },
    });
  }

  async deleteRole(roleId) {
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new Error('Role not found');
    }

    // Block deletion if the role is currently assigned to any user
    const assignmentCount = await this.prisma.userRole.count({
      where: { roleId },
    });

    if (assignmentCount > 0) {
      throw new Error(`Role is assigned to ${assignmentCount} user(s) and cannot be deleted. Unassign all users first.`);
    }

    return this.prisma.role.delete({
      where: { id: roleId },
    });
  }

  async getRoles(tenantId, { includeInactive = false, includeGlobal = true, skip = 0, take, search = '' } = {}) {
    const tenantFilter = [{ tenantId }];
    if (includeGlobal) {
      tenantFilter.push({ isGlobal: true });
    }

    const andConditions = [
      { OR: tenantFilter },
      ...(includeInactive ? [] : [{ isActive: true }]),
    ];

    if (search) {
      andConditions.push({
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    const whereClause = { AND: andConditions };

    const [roles, total] = await Promise.all([
      this.prisma.role.findMany({
        where: whereClause,
        skip,
        take,
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: {
              userRoles: { where: { tenantId } },
            },
          },
        },
      }),
      this.prisma.role.count({ where: whereClause }),
    ]);

    return { roles, total };
  }

  async getGlobalRoles({ includeInactive = false } = {}) {
    return this.prisma.role.findMany({
      where: {
        isGlobal: true,
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: { name: 'asc' },
      include: { _count: { select: { userRoles: true } } },
    });
  }

  async getRoleById(roleId) {
    return this.prisma.role.findUnique({
      where: { id: roleId },
    });
  }

  async assignRole(userId, roleId, assignedBy, tenantId) {
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new Error('Role not found');
    }

    if (!role.isActive) {
      throw new Error('Cannot assign inactive role');
    }

    if (!role.isGlobal && role.tenantId !== tenantId) {
      throw new Error('Role does not belong to this organization');
    }

    // PostgreSQL cannot use ON CONFLICT with nullable columns in the unique
    // constraint (@@unique([userId, tenantId])). Use findFirst + update/create.
    const existing = await this.prisma.userRole.findFirst({
      where: { userId, tenantId },
    });

    if (existing) {
      return this.prisma.userRole.update({
        where: { id: existing.id },
        data: { roleId, assignedBy },
      });
    }

    return this.prisma.userRole.create({
      data: { userId, roleId, tenantId, assignedBy },
    });
  }

  async removeRole(userId, roleId, tenantId) {
    return this.prisma.userRole.deleteMany({
      where: {
        userId,
        roleId,
        tenantId,
      },
    });
  }

  async getUserRoleAssignments(userId, tenantId) {
    return this.prisma.userRole.findMany({
      where: {
        userId,
        tenantId,  // Scope to this org's assignment
      },
      include: {
        role: true,
      },
    });
  }

  async seedDefaultRoles() {
    const expectedNames = Object.keys(DEFAULT_ROLE_PERMISSIONS);

    const existingCount = await this.prisma.role.count({
      where: { isGlobal: true, name: { in: expectedNames } },
    });

    if (existingCount >= expectedNames.length) {
      return [];
    }

    const existingRoles = await this.prisma.role.findMany({
      where: { isGlobal: true },
      select: { name: true },
    });
    const existingNames = new Set(existingRoles.map(r => r.name));

    const createdRoles = [];

    for (const [name, roleData] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
      if (existingNames.has(name)) continue;

      const role = await this.prisma.role.create({
        data: {
          tenantId: null,
          name,
          description: roleData.description,
          permissions: roleData.permissions,
          isGlobal: true,
        },
      });
      createdRoles.push(role);
    }

    return createdRoles;
  }

  /**
   * Find a global role by name. Used to assign default roles.
   */
  async getGlobalRoleByName(name) {
    return this.prisma.role.findFirst({
      where: { name, isGlobal: true, isActive: true },
    });
  }

  /**
   * Get the default "Member" global role (fallback for invited users with no role).
   * Auto-seeds default global roles if none exist.
   */
  async getDefaultMemberRole() {
    let role = await this.getGlobalRoleByName(DEFAULT_MEMBER_ROLE);
    if (!role) {
      // Auto-seed global roles if the default member role doesn't exist
      await this.seedDefaultRoles();
      role = await this.getGlobalRoleByName(DEFAULT_MEMBER_ROLE);
    }
    return role;
  }

  /**
   * Get the default "Creator" global role (assigned to org creators).
   * Auto-seeds default global roles if none exist.
   */
  async getDefaultCreatorRole() {
    let role = await this.getGlobalRoleByName('Creator');
    if (!role) {
      await this.seedDefaultRoles();
      role = await this.getGlobalRoleByName('Creator');
    }
    return role;
  }

  /**
   * Assign the Creator global role to a user for the given organization.
   * Called during org creation to ensure the creator has an explicit RBAC role.
   */
  async assignCreatorRole(userId, tenantId) {
    const creatorRole = await this.getDefaultCreatorRole();
    if (!creatorRole) {
      console.warn('[RBAC] Could not find or create Creator global role');
      return null;
    }
    return this.assignRole(userId, creatorRole.id, userId, tenantId);
  }

  /**
   * Assign the default Member global role to a user.
   * Called when a user joins an org without being assigned a specific role.
   */
  async assignDefaultMemberRole(userId, tenantId, assignedBy) {
    const memberRole = await this.getDefaultMemberRole();
    if (!memberRole) {
      console.warn('[RBAC] Could not find or create Member global role');
      return null;
    }
    return this.assignRole(userId, memberRole.id, assignedBy, tenantId);
  }

  /**
   * Get all user-tenant pairs assigned to a specific role.
   * Used for targeted cache invalidation when a role is updated/deleted.
   */
  async getUsersWithRole(roleId) {
    return this.prisma.userRole.findMany({
      where: { roleId },
      select: { userId: true, tenantId: true },
    });
  }

  /**
   * Get the data scope for a given service.
   * Returns 'all' if user can see all org data, 'own' if only their own.
   * Used by routes that need row-level data filtering.
   */
  async getServiceScope(userId, tenantId, service) {
    const permissions = await this.getUserPermissions(userId, tenantId);
    const servicePerm = permissions.find(p => p.service === service);
    if (!servicePerm) return null;
    return servicePerm.scope || SCOPES.OWN;
  }
}

export default RbacService;
export { RbacService };
