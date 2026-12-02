'use client';

import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import {  useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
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
import { registerUser } from '@/lib/actions/api-client';
import { PhoneInput } from '@/components/ui/phone-input';
import { SingleSelect } from '@/components/ui/single-select';
import { JOB_TITLE_OPTIONS } from '@/constants/job-titles';
import { useJoinOrganizationStore } from '@/store/join-organization';
import { signIn } from 'next-auth/react';
import { PasswordStrengthIndicator, isPasswordStrong } from '@/components/ui/password-strength';
import { useTranslation } from '@/components/providers/i18n-provider';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { LanguageSwitcher } from '@/components/language-switcher';

const signUpSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Please enter a valid phone number'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .refine((password) => isPasswordStrong(password), {
      message: 'Password must meet all strength requirements'
    }),
  title: z.string()
});

type SignUpFormData = z.infer<typeof signUpSchema>;

export default function SignUpViewPage() {
  const router = useLocaleRouter();
  const searchParams = useSearchParams();
  const callbackUrl =
    searchParams?.get('callbackUrl') || '/onboarding/verify-user';
  const [showPassword, setShowPassword] = useState(false);
  const { setCallbackUrl, getCallbackUrl, clearCallbackUrl } = useJoinOrganizationStore();
  const { t } = useTranslation();

  // Store callback URL if it's a join organization URL
  useEffect(() => {
    if (callbackUrl.includes('/join-organization')) {
      setCallbackUrl(callbackUrl);
    }
  }, [callbackUrl, setCallbackUrl]);

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      title: ''
    }
  });

  const passwordValue = watch('password');

  const onSubmit = async (data: SignUpFormData) => {
    try {
      const response = await registerUser(data);

      if (response.error) {
        throw new Error(response.error || 'Failed to register');
      }

      toast.success(t('auth.accountCreated'));
      await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: false
      });
      
      // Check if there's a stored callback URL for join organization
      const storedCallbackUrl = getCallbackUrl();
      if (storedCallbackUrl && storedCallbackUrl.includes('/join-organization')) {
        // Clear the stored URL and redirect to it
        clearCallbackUrl();
        router.push(storedCallbackUrl);
      } else {
        // Use the URL parameter callback or default
        router.push(callbackUrl ? callbackUrl : '/onboarding/verify-user');
      }
      router.refresh();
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
                {t('auth.createAccount')}
              </CardTitle>
              <CardDescription>
                {t('auth.enterInformation')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
                <div className='grid grid-cols-2 gap-4'>
                  <div className='grid gap-2'>
                    <Label htmlFor='firstName'>{t('auth.firstName')}</Label>
                    <Input
                      id='firstName'
                      placeholder={t('auth.firstNamePlaceholder')}
                      autoCapitalize='words'
                      autoComplete='given-name'
                      autoCorrect='off'
                      {...register('firstName')}
                      className={cn(errors.firstName && 'border-destructive')}
                    />
                    {errors.firstName && (
                      <p className='text-destructive text-sm'>
                        {errors.firstName.message}
                      </p>
                    )}
                  </div>
                  <div className='grid gap-2'>
                    <Label htmlFor='lastName'>{t('auth.lastName')}</Label>
                    <Input
                      id='lastName'
                      placeholder={t('auth.lastNamePlaceholder')}
                      autoCapitalize='words'
                      autoComplete='family-name'
                      autoCorrect='off'
                      {...register('lastName')}
                      className={cn(errors.lastName && 'border-destructive')}
                    />
                    {errors.lastName && (
                      <p className='text-destructive text-sm'>
                        {errors.lastName.message}
                      </p>
                    )}
                  </div>
                </div>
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
                  <Label htmlFor='phone'>{t('auth.phone')}</Label>
                  <Controller
                    name='phone'
                    control={control}
                    render={({ field }) => (
                      <PhoneInput
                        id='phone'
                        defaultCountry='US'
                        international
                        focusInputOnCountrySelection
                        countryCallingCodeEditable={false}
                        value={field.value}
                        onChange={(value) => field.onChange(value || '')}
                        className={cn(errors.phone && 'border-destructive')}
                      />
                    )}
                  />
                  {errors.phone && (
                    <p className='text-destructive text-sm'>
                      {errors.phone.message}
                    </p>
                  )}
                </div>
                <div className='grid gap-2 '>
                  <Label htmlFor='title'>{t('auth.jobTitle')}</Label>
                  <Controller
                    name='title'
                    control={control}
                    render={({ field }) => (
                      <SingleSelect
                        options={JOB_TITLE_OPTIONS}
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder={t('auth.selectJobTitle')}
                        searchPlaceholder={t('auth.searchJobTitles')}
                        emptyText={t('auth.noJobTitlesFound')}
                        className={cn(errors.title && 'border-destructive')}
                      />
                    )}
                  />
                  {errors.title && (
                    <p className='text-destructive text-sm'>
                      {errors.title.message}
                    </p>
                  )}
                </div>
                <div className='grid gap-2'>
                  <Label htmlFor='password'>{t('auth.password')}</Label>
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
                        {showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                      </span>
                    </button>
                  </div>
                  <PasswordStrengthIndicator password={passwordValue || ''} />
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
                      {t('auth.creatingAccount')}
                    </>
                  ) : (
                    t('auth.createAccount')
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter className='flex flex-col items-center gap-4'>
              <div className='text-center text-sm'>
                {t('auth.alreadyHaveAccountSignIn')}{' '}
                <Link
                  href={`/auth/sign-in${
                    callbackUrl !== '/onboarding/verify-user'
                      ? `?callbackUrl=${encodeURIComponent(callbackUrl)}`
                      : ''
                  }`}
                  className='text-primary font-medium hover:underline'
                >
                  {t('auth.signIn')}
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
