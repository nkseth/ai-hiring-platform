'use client';

import { useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { getCurrentUser } from '@/lib/actions/user';

export function useSessionRefresh() {
  const { data: session, update, status } = useSession();
  const refreshedRef = useRef(false);

  useEffect(() => {
    const refreshSession = async () => {
      // Only refresh once per page load and if user is authenticated
      if (refreshedRef.current || status !== 'authenticated' || !session?.user) {
        return;
      }

      try {
        refreshedRef.current = true;
        
        // Fetch latest user data from backend
        const userData = await getCurrentUser();
        
        if (!userData.error && userData) {
          // Update the session with fresh user data
       
          await update({
            user: userData,
            accessToken: (session as any).accessToken || (session.user as any)?.accessToken,
            tokenType: (session as any).tokenType || (session.user as any)?.tokenType
          });
        }
      } catch (error) {
        // Silently fail - keep existing session
      }
    };

    // Refresh session on page load with a small delay to ensure session is ready
    const timeoutId = setTimeout(refreshSession, 100);
    
    return () => clearTimeout(timeoutId);
  }, [session, status, update]);

  return { session, status };
}
