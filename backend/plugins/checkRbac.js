import fp from 'fastify-plugin';
import { RbacService } from '../services/rbac/index.js';
import { ACTIONS, SERVICES, SCOPES } from '../services/rbac/constants.js';
import { getCacheConnection } from '../lib/redis/connectionManager.js';

const CACHE_PREFIX = 'rbac:perms:';
const CACHE_TTL_SECONDS = 300; // 5 minutes

class RbacMiddleware {
  constructor(fastify) {
    this.fastify = fastify;
    this.rbacService = new RbacService(fastify.prisma);
    this.redis = null;
    try {
      this.redis = getCacheConnection();
    } catch {
      fastify.log.warn('RBAC: Redis cache unavailable, falling back to in-memory');
    }
    // In-memory fallback if Redis is unavailable
    this.memoryCache = new Map();
    this.cacheTimeout = 5 * 60 * 1000;
  }

  getCacheKey(userId, tenantId) {
    return `${CACHE_PREFIX}${userId}:${tenantId}`;
  }

  async getUserPermissions(userId, tenantId) {
    const cacheKey = this.getCacheKey(userId, tenantId);

    // Try Redis first
    if (this.redis) {
      try {
        const cached = await this.redis.get(cacheKey);
        if (cached) {
          return JSON.parse(cached);
        }
      } catch {
        // Redis read failed, fall through to compute
      }
    } else {
      // Fallback: in-memory
      const cached = this.memoryCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.permissions;
      }
    }

    const permissions = await this.rbacService.getUserPermissions(userId, tenantId);

    // Store in cache
    if (this.redis) {
      try {
        await this.redis.set(cacheKey, JSON.stringify(permissions), 'EX', CACHE_TTL_SECONDS);
      } catch {
        // Redis write failed, ignore
      }
    } else {
      this.memoryCache.set(cacheKey, { permissions, timestamp: Date.now() });
    }

    return permissions;
  }

  async clearCache(userId, tenantId) {
    const cacheKey = this.getCacheKey(userId, tenantId);
    if (this.redis) {
      try {
        await this.redis.del(cacheKey);
      } catch {
        // Redis delete failed, ignore
      }
    }
    this.memoryCache.delete(cacheKey);
  }

  /**
   * Clear cache for a specific user when their role changes.
   * Called explicitly from role assign/remove routes.
   */
  clearUserCache(userId, tenantId) {
    return this.clearCache(userId, tenantId);
  }

  hasPermission(permissions, service, action) {
    const servicePerm = permissions.find(p => p.service === service);
    if (!servicePerm) return false;

    const resolvedActions = this.resolveActions(servicePerm.actions || []);
    return resolvedActions.includes(action);
  }

  resolveActions(permissionActions) {
    const resolved = new Set();
    for (const action of permissionActions) {
      if (action === ACTIONS.WRITE) {
        resolved.add('write');
        resolved.add('create');
        resolved.add('read');
        resolved.add('update');
        resolved.add('delete');
      } else {
        resolved.add(action);
      }
    }
    return Array.from(resolved);
  }

  /**
   * Main permission check. Resolution order is handled by RbacService.getUserPermissions:
   *   1. ADMIN → all access
   *   2. Creator → all access (cannot be restricted)
   *   3. permission=false → no access (kill switch)
   *   4. RBAC role → role permissions
   *   5. No role → legacy auto-mapped permissions
   */
  async checkPermission(request, reply, service, action) {
    if (reply.sent || reply.raw.headersSent) {
      return;
    }

    const userId = request.user?.id;
    const tenantId = request.user?.currentOrganizationId || request.user?.organizationId;

    if (!userId) {
      return reply.status(401).send({
        success: false,
        error: 'Authentication required'
      });
    }

    if (!tenantId) {
      return reply.status(400).send({
        success: false,
        error: 'No organization context. Please provide currentOrgId.'
      });
    }

    try {
      // Platform admin bypasses everything
      const user = await this.fastify.prisma.user.findUnique({
        where: { id: userId },
        select: { role: true }
      });

      if (!user) {
        return reply.status(404).send({
          success: false,
          error: 'User not found'
        });
      }

      if (user.role === 'ADMIN') {
        return;
      }

      // Use cached permissions (respects full resolution chain including kill switch)
      const permissions = await this.getUserPermissions(userId, tenantId);

      // Empty permissions means either kill switch is active or no access
      if (!permissions || permissions.length === 0) {
        return reply.status(403).send({
          success: false,
          error: `Access denied. Required permission: ${service}:${action}`
        });
      }

      if (!this.hasPermission(permissions, service, action)) {
        return reply.status(403).send({
          success: false,
          error: `Access denied. Required permission: ${service}:${action}`
        });
      }
    } catch (error) {
      this.fastify.log.error(error, 'RBAC permission check failed');
      return reply.status(500).send({
        success: false,
        error: 'Failed to check permissions'
      });
    }
  }

  /**
   * Get the data scope for a service from cached permissions.
   * Returns 'all' or 'own'. Used by routes for row-level filtering.
   */
  async getServiceScope(userId, tenantId, service) {
    const permissions = await this.getUserPermissions(userId, tenantId);
    const servicePerm = permissions.find(p => p.service === service);
    if (!servicePerm) return null;
    return servicePerm.scope || SCOPES.OWN;
  }
}

async function checkRbac(fastify, options) {
  const rbacMiddleware = new RbacMiddleware(fastify);

  // Decorator: use in route preValidation to require a specific permission
  // Usage: preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('jobs', 'write')]
  fastify.decorate('requirePermission', function(service, action) {
    return async (request, reply) => {
      await rbacMiddleware.checkPermission(request, reply, service, action);
    };
  });

  // Expose the middleware instance for cache invalidation from routes
  fastify.decorate('rbacMiddleware', rbacMiddleware);

  // Decorator: get data scope for a service ('all' or 'own')
  // Usage: const scope = await fastify.getDataScope(request, 'jobs');
  fastify.decorate('getDataScope', async function(request, service) {
    const userId = request.user?.id;
    const tenantId = request.user?.currentOrganizationId || request.user?.organizationId;
    if (!userId || !tenantId) return SCOPES.OWN;
    return rbacMiddleware.getServiceScope(userId, tenantId, service);
  });

  // FIX #5: Removed the onResponse blanket cache clear.
  // Cache is now invalidated explicitly when roles are assigned/removed.
  // TTL-based expiry (5 min) handles the rest.
}

export default fp(checkRbac);
export { RbacMiddleware };
