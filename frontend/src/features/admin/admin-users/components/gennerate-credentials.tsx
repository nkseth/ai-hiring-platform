'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Copy, Check, Loader2, Mail, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { generateTempToken } from '@/lib/actions/admin/admin-user';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface GenerateCredentialsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data?: {
    email?: string;
    firstName?: string;
    lastName?: string;
  };
}

interface TokenResponse {
  tempAccessToken: string;
  expiresAt: string;
  message: string;
}

interface GenerateTokenApiResponse {
  success: boolean;
  message: string;
  data?: {
    tempAccessToken?: string;
    expiresAt?: string;
  };
}

export function GenerateCredentialsDialog({
  open,
  onOpenChange,
  data
}: GenerateCredentialsDialogProps) {
  const [tokenResponse, setTokenResponse] = useState<TokenResponse | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const generateCredentials = async () => {
    try {
      if (!data?.email) {
        toast.error('Email is required to generate credentials');
        return;
      }

      setIsLoading(true);
      const payload = { email: data.email };

      const response =
        (await generateTempToken(payload)) as GenerateTokenApiResponse;

      const tempAccessToken = response?.data?.tempAccessToken;
      const expiresAt = response?.data?.expiresAt;

      if (!tempAccessToken || !expiresAt) {
        throw new Error('Invalid token response from server');
      }

      setTokenResponse({
        tempAccessToken,
        expiresAt,
        message: response?.message || 'Credentials generated successfully'
      });
      toast.success('Credentials generated successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Token copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy token');
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    onOpenChange(newOpen);
    if (!newOpen) {
      setTokenResponse(null);
      setCopied(false);
    }
  };

  const formatExpirationDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const userName =
    data?.firstName && data?.lastName
      ? `${data.firstName} ${data.lastName}`
      : 'User';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            Generate Temp Login
          </DialogTitle>
          <DialogDescription>
            Generate temporary access credentials to login as{' '}
            <span className='font-medium'>{userName}</span> (Admin feature)
          </DialogDescription>
        </DialogHeader>

        {!tokenResponse ? (
          <div className='space-y-6'>
            {/* User Details */}
            <div className='space-y-2'>
              <div className='flex items-center justify-between text-sm'>
                <span className='text-muted-foreground'>Name:</span>
                <span className='font-medium'>{userName}</span>
              </div>
              {data?.email && (
                <div className='flex items-center justify-between text-sm'>
                  <span className='text-muted-foreground'>Email:</span>
                  <span className='font-medium'>{data.email}</span>
                </div>
              )}
            </div>

            <Separator />

            <div className='space-y-3'>
              <Label className='text-sm font-medium'>Generate via email</Label>
              <div className='grid gap-2'>
                {data?.email && (
                  <div className='bg-muted/40 border-border flex h-auto items-center justify-start rounded-md border p-3'>
                    <Mail className='mr-3 h-4 w-4' />
                    <div className='text-left'>
                      <div className='font-medium'>Email</div>
                      <div className='text-muted-foreground text-xs'>
                        {data.email}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className='flex justify-end space-x-2'>
              <Button
                variant='outline'
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={generateCredentials}
                disabled={isLoading || !data?.email}
              >
                {isLoading ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Generating...
                  </>
                ) : (
                  'Generate'
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className='space-y-4'>
            {/* Success Message */}
            <div className='bg-muted/30 border-border rounded-lg border p-3'>
              <div className='text-foreground flex items-center gap-2'>
                <Check className='bg-primary/15 text-primary h-4 w-4 rounded-full p-0.5' />
                <span className='text-sm font-medium'>Success!</span>
              </div>
              <p className='text-muted-foreground mt-1 text-sm'>
                {tokenResponse.message}
              </p>
            </div>

            {/* Token Display */}
            <div className='space-y-4'>
              <div className='space-y-2'>
                <Label htmlFor='token' className='text-sm font-medium'>
                  Access Token
                </Label>
                <div className='flex gap-2'>
                  <Input
                    id='token'
                    value={tokenResponse.tempAccessToken}
                    readOnly
                    className='bg-muted/20 font-mono text-xs'
                  />
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() =>
                      copyToClipboard(tokenResponse.tempAccessToken)
                    }
                  >
                    {copied ? (
                      <Check className='h-4 w-4' />
                    ) : (
                      <Copy className='h-4 w-4' />
                    )}
                  </Button>
                </div>
              </div>

              <div className='space-y-2'>
                <Label className='flex items-center gap-2 text-sm font-medium'>
                  <Clock className='h-4 w-4' />
                  Expires At
                </Label>
                <Input
                  value={formatExpirationDate(tokenResponse.expiresAt)}
                  readOnly
                  className='bg-muted/20 text-sm'
                />
              </div>
            </div>

            <div className='flex justify-end pt-2'>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
