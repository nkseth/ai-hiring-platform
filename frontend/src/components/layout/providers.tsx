'use client';

// Remove unused import:
// import { useTheme } from 'next-themes';
import React from 'react';
import { ActiveThemeProvider } from '../active-theme';
import { TokenMonitor } from '@/hooks/use-token-monitor';

export default function Providers({
  activeThemeValue,
  children
}: {
  activeThemeValue: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <ActiveThemeProvider initialTheme={activeThemeValue}>
        <TokenMonitor 
          checkInterval={60000} // Check every minute
          warningThreshold={5} // Warn 5 minutes before expiry
          autoLogout={true}
          showWarning={true}
        />
        {children}
      </ActiveThemeProvider>
    </>
  );
}
