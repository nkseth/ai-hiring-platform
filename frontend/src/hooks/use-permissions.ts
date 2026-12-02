'use client';

import { useCallback, useMemo } from 'react';
import { useAuthStore } from '@/store/auth-store';
import type { PermissionService, PermissionAction } from '@/lib/actions/rbac';

export const usePermissions = () => {
  const permissions = useAuthStore((state) => state.permissions);
  const user = useAuthStore((state) => state.user);
  const organization = useAuthStore((state) => state.organization);

  const hasPermission = useCallback(
    (service: PermissionService, action: PermissionAction): boolean => {
      if (!organization) return false;

      // Platform admin bypasses everything
      if (user?.role === 'ADMIN') return true;

      // Backend already resolves full permissions for Creator/Maintainer/RBAC roles
      // — no need to duplicate bypass logic here
      const servicePermission = permissions.find(
        (p) => p.service === service
      );

      if (!servicePermission) return false;

      return (servicePermission.actions as PermissionAction[]).includes(action);
    },
    [permissions, user, organization]
  );

  const canAccess = useCallback(
    (service: PermissionService, actions: PermissionAction[]): boolean => {
      return actions.some((action) => hasPermission(service, action));
    },
    [hasPermission]
  );

  const getServicePermissions = useCallback(
    (service: PermissionService): PermissionAction[] => {
      const servicePermission = permissions.find((p) => p.service === service);
      return (servicePermission?.actions as PermissionAction[]) || [];
    },
    [permissions]
  );

  const getServiceScope = useCallback(
    (service: PermissionService): string => {
      if (user?.role === 'ADMIN') return 'all';
      const servicePermission = permissions.find((p) => p.service === service);
      return servicePermission?.scope || 'own';
    },
    [permissions, user]
  );

  const isPlatformAdmin = useMemo(() => {
    return user?.role === 'ADMIN';
  }, [user]);

  const isOrgCreator = useMemo(() => {
    return !!user?.currentOrgRoles?.isCreator;
  }, [user]);

  return {
    permissions,
    hasPermission,
    canAccess,
    getServicePermissions,
    getServiceScope,
    isPlatformAdmin,
    isOrgCreator,
    isLoading: !organization,
  };
};
