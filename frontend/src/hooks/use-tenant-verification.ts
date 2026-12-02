// 'use client';

// import { useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { useTenantStore } from '@/store/tenant-store';

// export function useTenantVerification() {
//   const router = useRouter();
//   const { activeTenant, isVerified } = useTenantStore();

//   useEffect(() => {
//     // Only redirect if we have a tenant and it's not verified
//     if (activeTenant && !isVerified()) {
//       router.push('/dashboard/verification-required');
//     }
//   }, [activeTenant, isVerified, router]);

//   return {
//     isVerified: isVerified(),
//     activeTenant
//   };
// }
