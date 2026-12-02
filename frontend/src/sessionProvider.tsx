'use client';

import { SessionProvider } from 'next-auth/react';
import { ReactNode } from 'react';
import { SessionRefreshWrapper } from '@/components/session-refresh-wrapper';

interface SessionProviderProps {
  children: ReactNode;
}

function NextAuthSessionProvider({ children }: SessionProviderProps) {
  return (
    <SessionProvider>
      <SessionRefreshWrapper>
        {children}
      </SessionRefreshWrapper>
    </SessionProvider>
  );
}

export default NextAuthSessionProvider;
