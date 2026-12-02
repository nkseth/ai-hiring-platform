'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface DashboardSectionErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// Shared fallback for any dashboard route segment that doesn't define its own
// error.tsx - Next.js error boundaries bubble up, so this catches all of them.
export function DashboardSectionError({ error, reset }: DashboardSectionErrorProps) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className='flex min-h-[400px] flex-col items-center justify-center p-6'>
      <Alert variant='destructive' className='max-w-lg'>
        <AlertCircle className='h-4 w-4' />
        <AlertTitle>Something went wrong!</AlertTitle>
        <AlertDescription className='mt-2'>
          <div className='space-y-2'>
            <p className='text-sm'>
              {error.message || 'An unexpected error occurred while loading this page.'}
            </p>
            {error.digest && (
              <p className='text-muted-foreground text-xs'>Error ID: {error.digest}</p>
            )}
          </div>
        </AlertDescription>
      </Alert>

      <div className='mt-6 flex gap-2'>
        <Button onClick={reset} variant='outline' className='flex items-center gap-2'>
          <RefreshCw className='h-4 w-4' />
          Try again
        </Button>
        <Button onClick={() => (window.location.href = '/dashboard/overview')} variant='default'>
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
}
