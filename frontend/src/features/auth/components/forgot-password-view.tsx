'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2 } from 'lucide-react';
import { AuthLayoutLeft } from './auth-layout-left';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { forgotPassword } from '@/lib/actions/api-client';
import { useTranslation } from '@/components/providers/i18n-provider';
import { LanguageSwitcher } from '@/components/language-switcher';

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address')
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordView() {
  const router = useLocaleRouter();
  const { t } = useTranslation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema)
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    try {
      const response = await forgotPassword(data.email);

      if (response.error) {
        throw new Error(response.error || t('auth.failedToSendResetLink'));
      }

      toast.success(t('auth.passwordResetSent'));
      router.push('/auth/sign-in');
    } catch (error: any) {
      toast.error(error.message || t('errors.somethingWentWrong'));
    }
  };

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
                {t('auth.forgotPasswordTitle')}
              </CardTitle>
              <CardDescription>
                {t('auth.forgotPasswordDescription')}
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
                <Button
                  type='submit'
                  className='w-full'
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                      {t('auth.sendingResetLink')}
                    </>
                  ) : (
                    t('auth.sendResetLink')
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter>
              <div className='w-full text-center text-sm'>
                {t('auth.rememberPassword')}{' '}
                <Link
                  href='/auth/sign-in'
                  className='text-primary font-medium hover:underline'
                >
                  {t('auth.signIn')}
                </Link>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
