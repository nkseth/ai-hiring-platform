'use client';
import React from 'react';
import { useRoleCheck } from '@/hooks/use-role-check';

interface RoleGuardProps {
  children: React.ReactNode;
  role?: 'ADMIN' | 'USER';
  orgRole?: 'CREATOR' | 'MAINTAINER' | 'MEMBER';
  fallback?: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  role,
  orgRole,
  fallback = null
}) => {
  const { hasRole, hasOrgRole } = useRoleCheck();

  let hasAccess = true;

  if (role && !hasRole(role)) hasAccess = false;
  if (orgRole && !hasOrgRole(orgRole)) hasAccess = false;

  if (!hasAccess) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
