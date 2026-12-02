import { auth } from '@/auth'; // Adjust import based on your auth setup
import { checkRole, checkOrgRole, type User } from './role-utils';

export const getServerRoleCheck = async () => {
  const session = await auth();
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
    hasOrgRole: (orgRole: 'CREATOR' | 'MAINTAINER' | 'MEMBER') => checkOrgRole(user, orgRole)
  };
};
