'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { SessionExpiryHandler } from '@/components/session-expiry-handler';
import { AuthLayoutLeft } from './auth-layout-left';

const tempSignInSchema = z.object({
  tempAccessToken: z.string().min(1, 'Temporary access token is required'),
  otp: z
    .string()
    .min(1, 'OTP is required')
    .regex(/^\d{4}$/, 'OTP must be 4 digits')
});

type TempSignInFormData = z.infer<typeof tempSignInSchema>;

export default function TempLoginAsUserViewPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl') || '/dashboard/overview';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<TempSignInFormData>({
    resolver: zodResolver(tempSignInSchema)
  });

  const onSubmit = async (data: TempSignInFormData) => {
    try {
      const result = await signIn('temp-login', {
        tempAccessToken: data.tempAccessToken,
        otp: data.otp,
        redirect: false
      });

      if (result?.error) {
        console.error('Temporary sign in error:', result.error);
        // Display the actual error message from the backend
        toast.error(result.error);
      } else {
        toast.success('Successfully signed in with temporary access!');
        router.push(callbackUrl);
        router.refresh();
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    }
  };

  return (
    <div className='bg-background relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <AuthLayoutLeft />
      <SessionExpiryHandler />
      <div className='flex h-dvh items-center justify-center p-4 lg:p-8'>
        <div className='mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]'>
          <Card className='w-full'>
            <CardHeader className='space-y-1'>
              <CardTitle className='text-2xl font-semibold tracking-tight'>
                Temporary Access
              </CardTitle>
              <CardDescription>
                Enter your temporary access token and OTP to sign in
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
                <div className='grid gap-2'>
                  <Label htmlFor='tempAccessToken'>
                    Temporary Access Token
                  </Label>
                  <Input
                    id='tempAccessToken'
                    placeholder='Enter your temporary access token'
                    type='text'
                    autoCapitalize='none'
                    autoComplete='off'
                    autoCorrect='off'
                    {...register('tempAccessToken')}
                    className={cn(
                      errors.tempAccessToken && 'border-destructive'
                    )}
                  />
                  {errors.tempAccessToken && (
                    <p className='text-destructive text-sm'>
                      {errors.tempAccessToken.message}
                    </p>
                  )}
                </div>
                <div className='grid gap-2'>
                  <Label htmlFor='otp'>One-Time Password (OTP)</Label>
                  <Input
                    id='otp'
                    placeholder='000000'
                    type='text'
                    maxLength={6}
                    autoCapitalize='none'
                    autoComplete='one-time-code'
                    autoCorrect='off'
                    {...register('otp')}
                    className={cn(errors.otp && 'border-destructive')}
                  />
                  {errors.otp && (
                    <p className='text-destructive text-sm'>
                      {errors.otp.message}
                    </p>
                  )}
                </div>
                <Button
                  type='submit'
                  className='w-full'
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                      Signing in...
                    </>
                  ) : (
                    'Sign in with Temporary Access'
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter className='flex flex-col items-center gap-4'>
              <div className='w-full rounded-md border border-amber-200 bg-amber-50 p-3'>
                <p className='text-center text-sm text-amber-800'>
                  ⚠️ This session will expire in 15 minutes for security
                  purposes
                </p>
              </div>
              <p className='text-muted-foreground px-8 text-center text-xs'>
                This temporary access is for administrative purposes only.
                Please contact your system administrator if you need assistance.
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
