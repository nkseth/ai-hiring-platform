'use client';

import { ReactNode } from 'react';
import { useSessionRefresh } from '@/hooks/use-session-refresh';

interface SessionRefreshWrapperProps {
  children: ReactNode;
}

export function SessionRefreshWrapper({ children }: SessionRefreshWrapperProps) {
  // This hook will automatically refresh the session on page load
  useSessionRefresh();
  
  return <>{children}</>;
}
