export interface User {
  role: 'ADMIN' | 'USER';
  orgRole?: 'CREATOR' | 'MAINTAINER' | 'MEMBER';
}

export const checkRole = (
  user: User | null,
  requiredRole: 'ADMIN' | 'USER'
) => {
  if (!user) return false;
  if (requiredRole === 'ADMIN') return user.role === 'ADMIN';
  return user.role === 'ADMIN' || user.role === 'USER';
};

export const checkOrgRole = (
  user: User | null,
  requiredOrgRole: 'CREATOR' | 'MAINTAINER' | 'MEMBER'
) => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true; // Admin can access everything

  if (!user.orgRole) return false;

  // Role hierarchy: CREATOR > MAINTAINER > MEMBER
  const roleHierarchy = { CREATOR: 3, MAINTAINER: 2, MEMBER: 1 };
  return roleHierarchy[user.orgRole] >= roleHierarchy[requiredOrgRole];
};
