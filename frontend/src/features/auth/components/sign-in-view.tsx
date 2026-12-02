'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayoutLeft } from './auth-layout-left';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { useJoinOrganizationStore } from '@/store/join-organization';
import { SessionExpiryHandler } from '@/components/session-expiry-handler';
import { useTranslation } from '@/components/providers/i18n-provider';
import { LanguageSwitcher } from '@/components/language-switcher';

const signInSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required')
});

type SignInFormData = z.infer<typeof signInSchema>;

export default function SignInViewPage() {
  const router = useLocaleRouter();
  const [showPassword, setShowPassword] = useState(false);
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl') || '/dashboard/overview';
  const reason = searchParams?.get('reason');
  const { setCallbackUrl, getCallbackUrl, clearCallbackUrl } = useJoinOrganizationStore();
  const { t } = useTranslation();

  // Show appropriate message based on logout reason
  useEffect(() => {
    if (reason) {
      switch (reason) {
        case 'expired':
          toast.error(t('auth.sessionExpired'));
          break;
        case 'locked':
          toast.error(t('auth.accountLocked'));
          break;
        case 'unauthorized':
          toast.error(t('auth.accessDenied'));
          break;
        case 'invalid':
          toast.error(t('auth.invalidSession'));
          break;
        case 'session_expired':
          toast.error(t('auth.sessionExpired'));
          break;
        default:
          if (reason === 'error') {
            toast.error(t('auth.errorOccurred'));
          }
      }
    }
  }, [reason, t]);

  // Store callback URL if it's a join organization URL
  useEffect(() => {
    if (callbackUrl.includes('/join-organization')) {
      setCallbackUrl(callbackUrl);
    }
  }, [callbackUrl, setCallbackUrl]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema)
  });

  const onSubmit = async (data: SignInFormData) => {
    try {
      const result = await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: false
      });

      if (result?.error) {
        // Handle different error types
        let errorMessage = t('auth.authenticationFailed');

        if (result.error === 'CredentialsSignin') {
          errorMessage = t('auth.invalidEmailOrPassword');
        } else {
          // Use the actual error message
          errorMessage = result.error;
        }

        toast.error(errorMessage);
      } else {
        toast.success(t('auth.successfullySignedIn'));
        
        // Check if there's a stored callback URL for join organization
        const storedCallbackUrl = getCallbackUrl();
        if (storedCallbackUrl && storedCallbackUrl.includes('/join-organization')) {
          // Clear the stored URL and redirect to it
          clearCallbackUrl();
          router.push(storedCallbackUrl);
        } else {
          // Use the URL parameter callback or default
          router.push(callbackUrl);
        }
        router.refresh();
      }
    } catch (error) {
      toast.error(t('auth.unexpectedError'));
    }
  };

  return (
    <div className='bg-background relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <AuthLayoutLeft />
      <SessionExpiryHandler />
      <div className='flex h-dvh items-center justify-center p-4 lg:p-8'>
        {/* Language Switcher - Top Right */}
        <div className='absolute top-4 right-4 z-50'>
          <LanguageSwitcher />
        </div>
        <div className='mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]'>
          <Card className='w-full'>
            <CardHeader className='space-y-1'>
              <CardTitle className='text-2xl font-semibold tracking-tight'>
                {t('auth.signIn')}
              </CardTitle>
              <CardDescription>
                {t('auth.enterEmailPassword')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
                <div className='grid gap-2'>
                  <Label htmlFor='email'>{t('auth.email')}</Label>
                  <Input
                    id='email'
                    placeholder={t('auth.emailPlaceholder')}
                    type='email'
                    autoCapitalize='none'
                    autoComplete='email'
                    autoCorrect='off'
                    {...register('email')}
                    className={cn(errors.email && 'border-destructive')}
                  />
                  {errors.email && (
                    <p className='text-destructive text-sm'>
                      {errors.email.message}
                    </p>
                  )}
                </div>
                <div className='grid gap-2'>
                  <div className='flex items-center justify-between'>
                    <Label htmlFor='password'>{t('auth.password')}</Label>
                    <Link
                      href='/auth/forgot-password'
                      className='text-primary text-sm font-medium hover:underline'
                    >
                      {t('auth.forgotPasswordLink')}
                    </Link>
                  </div>
                  <div className='relative'>
                    <Input
                      id='password'
                      type={showPassword ? 'text' : 'password'}
                      autoCapitalize='none'
                      autoComplete='current-password'
                      {...register('password')}
                      className={cn(errors.password && 'border-destructive')}
                    />
                    <button
                      type='button'
                      onClick={() => setShowPassword(!showPassword)}
                      className='text-muted-foreground absolute top-1/2 right-3 -translate-y-1/2'
                    >
                      {showPassword ? (
                        <EyeOff className='h-4 w-4' />
                      ) : (
                        <Eye className='h-4 w-4' />
                      )}
                      <span className='sr-only'>
                        {showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                      </span>
                    </button>
                  </div>
                  {errors.password && (
                    <p className='text-destructive text-sm'>
                      {errors.password.message}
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
                      {t('auth.signingIn')}
                    </>
                  ) : (
                    t('auth.signIn')
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter className='flex flex-col items-center gap-4'>
              <div className='text-center text-sm'>
                {t('auth.dontHaveAccount')}{' '}
                <Link
                  href={`/auth/sign-up${
                    callbackUrl !== '/onboarding/verify-user'
                      ? `?callbackUrl=${encodeURIComponent(callbackUrl)}`
                      : ''
                  }`}
                  className='text-primary font-medium hover:underline'
                >
                  {t('auth.signUp')}
                </Link>
              </div>
              <p className='text-muted-foreground px-8 text-center text-xs'>
                {t('auth.byClickingContinue')}{' '}
                <Link
                  href='/terms'
                  className='hover:text-primary underline underline-offset-4'
                >
                  {t('auth.termsOfService')}
                </Link>{' '}
                {t('auth.and')}{' '}
                <Link
                  href='/privacy'
                  className='hover:text-primary underline underline-offset-4'
                >
                  {t('auth.privacyPolicy')}
                </Link>
                .
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
