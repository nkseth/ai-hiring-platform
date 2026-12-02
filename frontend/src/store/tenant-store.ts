// // lib/store/tenant-store.ts
// import { create } from 'zustand';
// import { persist, createJSONStorage } from 'zustand/middleware';

// export interface Organization {
//   id: number;
//   name: string;
//   avatar?: string;
//   description?: string;
//   createdAt?: string;
//   updatedAt?: string;
//   verified?: boolean;
//   isActive?: boolean;
//   orgId: string;
//   email: string;
//   domain: string;
//   category: string;
//   industry: string;
//   createdBy: number;
// }

// interface TenantState {
//   activeTenant: Organization | null;
//   tenants: Organization[];
//   isLoading: boolean;
//   setActiveTenant: (tenant: Organization | null) => void;
//   setTenants: (tenants: Organization[]) => void;
//   setIsLoading: (loading: boolean) => void;
//   isVerified: () => boolean;
//   clearTenant: () => void;
// }

// export const useTenantStore = create<TenantState>()(
//   persist(
//     (set, get) => ({
//       activeTenant: null,
//       tenants: [],
//       isLoading: false,
//       setActiveTenant: (tenant) => set({ activeTenant: tenant }),
//       setTenants: (tenants) => set({ tenants }),
//       setIsLoading: (loading) => set({ isLoading: loading }),
//       isVerified: () => {
//         const { activeTenant } = get();
//         return activeTenant?.verified === true;
//       },
//       clearTenant: () => set({ activeTenant: null, tenants: [] })
//     }),
//     {
//       name: 'tenant-storage',
//       storage: createJSONStorage(() => localStorage),
//       partialize: (state) => ({
//         activeTenant: state.activeTenant,
//         tenants: state.tenants
//       })
//     }
//   )
// );

// // Server-side utility function
// export function checkTenantVerification(tenant: Organization | null): boolean {
//   return tenant?.verified === true;
// }
