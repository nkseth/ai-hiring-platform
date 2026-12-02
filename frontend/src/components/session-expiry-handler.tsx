'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';

export function SessionExpiryHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const hasShownToast = useRef(false);
  
  useEffect(() => {
    // Check for 'reason' parameter (used by token monitor and middleware)
    const reason = searchParams.get('reason');
    
    // Only show toast once and only for session expiry, not for other auth errors
    if ((reason === 'expired' || reason === 'session_expired') && !hasShownToast.current) {
      hasShownToast.current = true;
      toast.error('Your session has expired. Please sign in again.', {
        duration: 5000,
      });
      
      // Clear the reason parameter from the URL to prevent re-triggering
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete('reason');
      const newUrl = newSearchParams.toString() ? `?${newSearchParams.toString()}` : '';
      router.replace(newUrl || window.location.pathname, { scroll: false });
    }
  }, [searchParams, router]);
  
  return null;
}