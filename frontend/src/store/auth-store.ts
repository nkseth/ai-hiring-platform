import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  title: string;
  role: string;
  avatar: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  currentOrganizationId: number | null;
  currentOrgRoles: {
    isMember: boolean;
    isMaintainer: boolean;
    isCreator: boolean;
  };
};

export type Organization = {
  id: number;
  orgId: string;
  name: string;
  email: string;
  domain: string;
  uniqueId: string;
  category: string;
  industry: string;
  verified: boolean;
  createdBy: number;
};

export type UserPermission = {
  service: string;
  actions: string[];
  scope?: 'all' | 'own';
};

type AuthState = {
  user: User | null;
  organization: Organization | null;
  permissions: UserPermission[];
  verificationState: {
    emailVerified: boolean;
    phoneVerified: boolean;
    verificationType: 'EMAIL' | 'PHONE' | null;
    verificationId: number | null;
  };
  setUser: (user: User | null) => void;
  setOrganization: (organization: Organization | null) => void;
  setPermissions: (permissions: UserPermission[]) => void;
  setVerificationState: (
    state: Partial<AuthState['verificationState']>
  ) => void;
  reset: () => void;
};

const initialVerificationState = {
  emailVerified: false,
  phoneVerified: false,
  verificationType: null,
  verificationId: null
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      organization: null,
      permissions: [],
      verificationState: initialVerificationState,
      setUser: (user) => set({ user }),
      setOrganization: (organization) => set({ organization }),
      setPermissions: (permissions) => set({ permissions }),
      setVerificationState: (state) =>
        set((prev) => ({
          verificationState: { ...prev.verificationState, ...state }
        })),
      reset: () =>
        set({
          user: null,
          organization: null,
          permissions: [],
          verificationState: initialVerificationState
        })
    }),
    {
      name: 'auth-storage'
    }
  )
);
