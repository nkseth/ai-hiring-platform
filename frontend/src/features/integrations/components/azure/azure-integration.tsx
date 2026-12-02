'use client';

import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { useRouter } from 'next/navigation';

export function AzureIntegrationCard() {
  const { data: session } = useSession();
  const router = useRouter();

  const handleConnectClick = () => {
    if (!session?.accessToken) {
      console.error('No session token available');
      return;
    }

    // Redirect to backend OAuth initiation endpoint with token
    const backendUrl =
      process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
    const redirectUrl = `${backendUrl}/integrations/auth/azure/initiate?token=${session.accessToken}`;

    window.location.href = redirectUrl;
  };

  return (
    <Card className='transition-all duration-200 hover:shadow-md'>
      <CardHeader className='pb-3'>
        <CardTitle className='flex items-center gap-3'>
          <div className='flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-blue-700'>
            <svg
              className='h-6 w-6 text-white'
              viewBox='0 0 24 24'
              fill='currentColor'
            >
              <path d='M11.4 24H0L8.7 0h5.5L11.4 24zm12.6-9.9L17.5 0H24L12 24h5.5l6.5-9.9z' />
            </svg>
          </div>
          <div>
            <div className='font-semibold'>Microsoft Azure</div>
            <div className='text-muted-foreground text-xs font-normal'>
              Azure Account
            </div>
          </div>
        </CardTitle>
        <CardDescription className='text-sm'>
          Connect your Microsoft Azure account to sync your profile information
          and access Azure services.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-4 pt-0'>
        <Button
          onClick={handleConnectClick}
          disabled={!session?.accessToken}
          className='w-full bg-transparent'
          variant='outline'
        >
          {session?.accessToken ? 'Connect Azure Account' : 'Login Required'}
        </Button>

        {!session?.accessToken && (
          <p className='text-muted-foreground text-center text-xs'>
            Please log in to connect your Azure account
          </p>
        )}
      </CardContent>
    </Card>
  );
}
