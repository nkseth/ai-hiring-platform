'use client';

import {
  checkRole,
  checkOrgRole,
  type User
} from '@/features/profile/utils/role-check/role-utils';
import { useSession } from 'next-auth/react';

export const useRoleCheck = () => {
  const { data: session } = useSession();
  const sessionUser = session?.user;
  
  // Map session user to the expected User type for role checking
  const user: User | null = sessionUser ? {
    role: (sessionUser.role as 'ADMIN' | 'USER') || 'USER',
    // Map currentOrgRoles to orgRole string
    orgRole: sessionUser.currentOrgRoles?.isCreator 
      ? 'CREATOR'
      : sessionUser.currentOrgRoles?.isMaintainer
      ? 'MAINTAINER' 
      : sessionUser.currentOrgRoles?.isMember
      ? 'MEMBER'
      : undefined
  } : null;

  return {
    user,
    hasRole: (role: 'ADMIN' | 'USER') => checkRole(user, role),
    hasOrgRole: (orgRole: 'CREATOR' | 'MAINTAINER' | 'MEMBER') =>
      checkOrgRole(user, orgRole)
  };
};
