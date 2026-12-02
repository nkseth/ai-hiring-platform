'use client';

import React from 'react';
import {
  useVerificationStatus,
  VerificationDashboard,
  VerificationError,
  VerificationLoading
} from '@/features/verification';

export default function VerificationRequiredPage() {
  const {
    verificationStatus,
    error,
    isLoading,
    isRefreshing,
    refresh
  } = useVerificationStatus();

  if (error) {
    return <VerificationError error={error} onRefresh={refresh} />;
  }

  if (!verificationStatus || isLoading) {
    return <VerificationLoading />;
  }

  // Show verification dashboard for admin users (creators and maintainers)
  return (
    <VerificationDashboard 
      status={verificationStatus} 
      onRefresh={refresh} 
      isRefreshing={isRefreshing}
    />
  );
}
