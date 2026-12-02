'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { LocaleLink } from '@/components/locale-link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useQueryState } from 'nuqs';
import { AuthLayoutLeft } from './auth-layout-left';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { resetPassword } from '@/lib/actions/api-client';
import { LanguageSwitcher } from '@/components/language-switcher';

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Password must be at least 8 characters')
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword']
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordView() {
  const router = useRouter();
  const [token] = useQueryState('token');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema)
  });

  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!token) {
      toast.error('Invalid or missing reset token');
      return;
    }

    try {
      const response = await resetPassword(token, data.password);

      if (response.error) {
        throw new Error(response.error || 'Failed to reset password');
      }

      toast.success('Password reset successfully');
      router.push('/auth/sign-in');
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    }
  };

  if (!token) {
    return (
      <div className='flex min-h-screen items-center justify-center p-4'>
        <Card className='w-full max-w-md'>
          <CardHeader>
            <CardTitle>Invalid Reset Link</CardTitle>
            <CardDescription>
              The password reset link is invalid or has expired.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className='w-full'>
              <LocaleLink href='/auth/forgot-password'>Request a new link</LocaleLink>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className='bg-background relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <AuthLayoutLeft />
      <div className='flex h-dvh items-center justify-center p-4 lg:p-8'>
        {/* Language Switcher - Top Right */}
        <div className='absolute top-4 right-4 z-50'>
          <LanguageSwitcher />
        </div>
        <div className='mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]'>
          <Card className='w-full'>
            <CardHeader className='space-y-1'>
              <CardTitle className='text-2xl font-semibold tracking-tight'>
                Reset your password
              </CardTitle>
              <CardDescription>Enter your new password below</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
                <div className='grid gap-2'>
                  <Label htmlFor='password'>New Password</Label>
                  <div className='relative'>
                    <Input
                      id='password'
                      type={showPassword ? 'text' : 'password'}
                      autoCapitalize='none'
                      autoComplete='new-password'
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
                        {showPassword ? 'Hide password' : 'Show password'}
                      </span>
                    </button>
                  </div>
                  {errors.password && (
                    <p className='text-destructive text-sm'>
                      {errors.password.message}
                    </p>
                  )}
                </div>
                <div className='grid gap-2'>
                  <Label htmlFor='confirmPassword'>Confirm Password</Label>
                  <div className='relative'>
                    <Input
                      id='confirmPassword'
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoCapitalize='none'
                      autoComplete='new-password'
                      {...register('confirmPassword')}
                      className={cn(
                        errors.confirmPassword && 'border-destructive'
                      )}
                    />
                    <button
                      type='button'
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className='text-muted-foreground absolute top-1/2 right-3 -translate-y-1/2'
                    >
                      {showConfirmPassword ? (
                        <EyeOff className='h-4 w-4' />
                      ) : (
                        <Eye className='h-4 w-4' />
                      )}
                      <span className='sr-only'>
                        {showConfirmPassword
                          ? 'Hide password'
                          : 'Show password'}
                      </span>
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className='text-destructive text-sm'>
                      {errors.confirmPassword.message}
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
                      Resetting password...
                    </>
                  ) : (
                    'Reset password'
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter>
              <div className='w-full text-center text-sm'>
                Remember your password?{' '}
                <LocaleLink
                  href='/auth/sign-in'
                  className='text-primary font-medium hover:underline'
                >
                  Sign in
                </LocaleLink>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
