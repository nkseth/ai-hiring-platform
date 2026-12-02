'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { validateToken, isTokenNearExpiry } from '@/lib/token-validation';
import { signOut } from 'next-auth/react';
import { toast } from 'sonner';

interface UseTokenMonitorOptions {
  checkInterval?: number; // in milliseconds, default 60000 (1 minute)
  warningThreshold?: number; // in minutes before expiry to show warning, default 5
  autoLogout?: boolean; // whether to auto logout on expiry, default true
  showWarning?: boolean; // whether to show warning toast, default true
}

/**
 * Hook to monitor JWT token expiration and handle automatic logout
 */
export function useTokenMonitor(options: UseTokenMonitorOptions = {}) {
  const { data: session, status } = useSession();
  const {
    checkInterval = 60000, // 1 minute
    warningThreshold = 5, // 5 minutes
    autoLogout = true,
    showWarning = true
  } = options;

  useEffect(() => {
    if (status !== 'authenticated' || !session?.accessToken) {
      return;
    }

    const checkToken = () => {
      const token = session.accessToken as string;
      const validation = validateToken(token);

      if (!validation.isValid) {
        if (validation.isExpired && autoLogout) {
          signOut({
            callbackUrl: '/auth/sign-in?reason=expired',
            redirect: true
          });
          return;
        }
        
        if (validation.reason === 'malformed' && autoLogout) {
          signOut({
            callbackUrl: '/auth/sign-in?reason=invalid',
            redirect: true
          });
          return;
        }
      }

      // Check if token is near expiry and show warning
      if (validation.isValid && showWarning && isTokenNearExpiry(token, warningThreshold)) {
        toast.warning(`Your session will expire in ${warningThreshold} minutes. Please save your work.`, {
          duration: 10000,
          id: 'token-expiry-warning' // Prevent duplicate warnings
        });
      }
    };

    // Initial check
    checkToken();

    // Set up interval
    const interval = setInterval(checkToken, checkInterval);

    return () => clearInterval(interval);
  }, [session, status, checkInterval, warningThreshold, autoLogout, showWarning]);

  // Return current token status
  if (status !== 'authenticated' || !session?.accessToken) {
    return { isValid: false, isExpired: false };
  }

  const validation = validateToken(session.accessToken as string);
  return {
    isValid: validation.isValid,
    isExpired: validation.isExpired,
    isNearExpiry: validation.isValid ? isTokenNearExpiry(session.accessToken as string, warningThreshold) : false,
    decodedToken: validation.decodedToken
  };
}

/**
 * Component that monitors token expiration globally
 * Add this to your layout or app component
 */
export function TokenMonitor(props: UseTokenMonitorOptions = {}) {
  useTokenMonitor(props);
  return null;
}
