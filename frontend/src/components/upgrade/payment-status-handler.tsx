'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';

export function PaymentStatusHandler() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const paymentSuccess = searchParams.get('paymentSuccess');
    const paymentCancel = searchParams.get('paymentCancel');
    const planId = searchParams.get('planId');

    if (paymentSuccess === 'true') {
      toast.success(
        planId 
          ? `Payment successful! Your plan has been activated.`
          : 'Payment successful!'
      );
      
      // Clean up URL parameters
      const url = new URL(window.location.href);
      url.searchParams.delete('paymentSuccess');
      url.searchParams.delete('planId');
      window.history.replaceState({}, '', url.toString());
    }

    if (paymentCancel === 'true') {
      toast.error('Payment was cancelled. You can try again anytime.');
      
      // Clean up URL parameters
      const url = new URL(window.location.href);
      url.searchParams.delete('paymentCancel');
      window.history.replaceState({}, '', url.toString());
    }
  }, [searchParams]);

  return null; // This component doesn't render anything
}