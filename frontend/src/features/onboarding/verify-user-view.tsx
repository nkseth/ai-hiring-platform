'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { Loader2, Mail, LogOut, CheckCircle, Send } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

import { useAuthStore } from '@/store/auth-store';
import { useJoinOrganizationStore } from '@/store/join-organization';

// Actions
import {
  sendVerificationOtp,
  verifyUser,
  getCurrentUser
} from '@/lib/actions/user';

import { AuthLayoutLeft } from '../auth/components/auth-layout-left';
import { useTranslation } from '@/components/providers/i18n-provider';

// OTP Input Component
interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  id?: string;
}

function OtpInput({ value, onChange, error, id }: OtpInputProps) {
  const inputRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  
  const handleChange = (index: number, newValue: string) => {
    if (newValue.length > 1) {
      newValue = newValue.slice(-1);
    }
    
    const newOtp = value.split('');
    newOtp[index] = newValue;
    const updatedOtp = newOtp.join('');
    
    onChange(updatedOtp);
    
    // Auto focus next input
    if (newValue && index < 3) {
      inputRefs[index + 1].current?.focus();
    }
  };
  
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };
  
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedValue = e.clipboardData.getData('text').slice(0, 4);
    onChange(pastedValue);
    
    // Focus the last input or the next empty one
    const nextIndex = Math.min(pastedValue.length, 3);
    inputRefs[nextIndex].current?.focus();
  };
  
  return (
    <div className="flex gap-2 justify-center">
      {[0, 1, 2, 3].map((index) => (
        <Input
          key={index}
          ref={inputRefs[index]}
          id={index === 0 ? id : undefined}
          type="text"
          inputMode="numeric"
          pattern="\d*"
          maxLength={1}
          value={value[index] || ''}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={index === 0 ? handlePaste : undefined}
          className={cn(
            "w-12 h-12 text-center text-lg font-semibold",
            error && "border-destructive focus-visible:ring-destructive"
          )}
        />
      ))}
    </div>
  );
}

// Note: The schema will be created dynamically with translations
const createOtpSchema = (t: (key: string) => string) => z.object({
  otp: z.string().min(4, t('onboarding.otpRequired')).max(4, t('onboarding.otpRequired'))
});
type OtpFormData = z.infer<ReturnType<typeof createOtpSchema>>;

export default function VerifyUserView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl');
  const { data: session, update } = useSession();
  const { user, setUser } = useAuthStore();
  const { getCallbackUrl } = useJoinOrganizationStore();
  const storedCallbackUrl = getCallbackUrl();
  const { t } = useTranslation();

  // Ref to prevent duplicate API calls in React Strict Mode
  const hasInitialized = useRef(false);

  // EMAIL states
  const [isSendingOtpEmail, setIsSendingOtpEmail] = useState(false);
  const [otpSentEmail, setOtpSentEmail] = useState(false); // Changed to false initially
  const [cooldownEmail, setCooldownEmail] = useState(0);

  // Form
  const {
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    setValue
  } = useForm<OtpFormData>({
    resolver: zodResolver(createOtpSchema(t))
  });

  // Cooldown timer for email
  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;
    if (cooldownEmail > 0) {
      interval = setInterval(() => setCooldownEmail((p) => p - 1), 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [cooldownEmail]);

  // Initial fetch and OTP kick-off
  useEffect(() => {
    // Prevent duplicate calls in React Strict Mode
    if (hasInitialized.current) {
      return;
    }
    
    const fetchUserDataAndSendOtp = async () => {
      try {
        const userData = await getCurrentUser();
   
        if (!userData.error) {
          setUser(userData);
      
          const emailVerified = !!userData.emailVerified;
          
          // If email is verified, redirect immediately
          if (emailVerified) {
            handleRedirectAfterVerification(userData);
            return;
          }

          // If email is not verified, send initial email OTP
          if (!emailVerified) {
            // Send initial email OTP
            try {
              const response = await sendVerificationOtp('EMAIL');
              if (!response?.error) {
                setOtpSentEmail(true);
                setCooldownEmail(30);
              }
            } catch (error) {
              // Silent fail for initial send
            }
          }
        } else {
          toast.error(userData.message);
        }
      } catch (error) {
        toast.error(t('onboarding.failedToLoadUserData'));
      }
    };
    
    hasInitialized.current = true;
    fetchUserDataAndSendOtp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRedirectAfterVerification = (maybeUser = user) => {
    const u = maybeUser || user;
    // Redirect when email verification is complete (mobile verification removed)
    if (u?.emailVerified) {
      if (
        storedCallbackUrl &&
        storedCallbackUrl.includes('/join-organization/')
      ) {
        router.push(storedCallbackUrl);
      } else if (callbackUrl) {
        router.push(callbackUrl);
      } else {
        if (u?.currentOrganizationId && u.currentOrganizationId !== 0) {
          router.push('/dashboard/overview');
        } else {
          router.push('/onboarding/create-organization');
        }
      }
    }
  };

  // Manual resend with feedback for email only
  const resendOtp = async () => {
    setIsSendingOtpEmail(true);
    try {
      const response = await sendVerificationOtp('EMAIL');
      if (response?.error)
        throw new Error(response.message || 'Failed to send OTP');
      setOtpSentEmail(true);
      setCooldownEmail(30);
      toast.success(t('onboarding.verificationCodeSentSuccess'));
    } catch (error: any) {
      toast.error(error?.message || t('onboarding.failedToSendVerificationCode'));
    } finally {
      setIsSendingOtpEmail(false);
    }
  };

  // Submit handler - only for email verification
  const onSubmit = async (data: OtpFormData) => {
    try {
      const response = await verifyUser('EMAIL', data.otp);
      debugger
      if (response?.error) throw new Error(response.message || 'Invalid OTP');

      // Update session user if available - ensure proper structure for JWT callback
      if (session && response?.user) {
        await update({ 
          user: response.user,
          accessToken: (session as any).accessToken || (session.user as any)?.accessToken,
          tokenType: (session as any).tokenType || (session.user as any)?.tokenType 
        });
      }

      // Update local user store
      if (response?.user) {
        setUser(response.user);
      }

      toast.success(t('onboarding.emailVerifiedSuccessfully'));
      reset();

      // After email verification, redirect immediately since mobile verification is removed
      const emailVerifiedNow = !!response?.user?.emailVerified;
      
      if (emailVerifiedNow) {
        setTimeout(async () => {
          // Refresh session one more time to ensure middleware gets updated token
          await update({
            user: response.user,
            accessToken: (session as any)?.accessToken,
            tokenType: (session as any)?.tokenType
          });
          
          // Navigate to appropriate page after session refresh
          handleRedirectAfterVerification(response?.user);
        }, 500);
      }
    } catch (error: any) {
      toast.error(error?.message || t('onboarding.invalidVerificationCode'));
    }
  };

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/auth/sign-in' });
  };

  // Active channel cooldown/sending/sent states for UI
  // const isSendingActive =
  //   activeTab === 'email' ? isSendingOtpEmail : isSendingOtpMobile;
  // const cooldownActive = activeTab === 'email' ? cooldownEmail : cooldownMobile;
  // const otpSentActive = activeTab === 'email' ? otpSentEmail : otpSentMobile;

  // Helper labels
  // const activeIcon = useMemo(
  //   () => (activeTab === 'email' ? Mail : Phone),
  //   [activeTab]
  // );
  // const activeLabel = activeTab === 'email' ? 'Email' : 'Mobile';

  return (
    <div className='bg-background relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <AuthLayoutLeft />

      <div className='flex h-dvh items-center justify-center p-4 lg:p-8'>
        <div className='mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[440px]'>
          <Card className='w-full'>
            <CardHeader className='space-y-1 text-center'>
              <div className='bg-primary/10 mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full'>
                <Mail className='text-primary h-6 w-6' />
              </div>
              <CardTitle className='text-2xl font-semibold tracking-tight'>
                {t('onboarding.verifyYourEmail')}
              </CardTitle>
              <CardDescription>
                {t('onboarding.verificationCodeSent')}
              </CardDescription>
            </CardHeader>

            <CardContent className='space-y-6'>
              {/* Email verification form */}
              {/* Email Display */}
              <div className='bg-muted/50 flex items-center gap-3 rounded-lg border p-4'>
                <div className='bg-primary/10 flex h-10 w-10 items-center justify-center rounded-full'>
                  <Mail className='text-primary h-5 w-5' />
                </div>
                <div className='flex-1 space-y-1'>
                  <p className='text-sm font-medium'>
                    {user?.email || 'Your email'}
                  </p>
                  <div className='flex items-center gap-1.5'>
                    {otpSentEmail && (
                      <CheckCircle className='h-3.5 w-3.5 text-green-500' />
                    )}
                    <p className='text-muted-foreground text-xs'>
                      {otpSentEmail
                        ? t('onboarding.verificationCodeSentToEmail')
                        : t('onboarding.verificationCodeWillBeSent')}
                    </p>
                  </div>
                </div>
              </div>

              {/* OTP Form */}
              <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
                <div className='space-y-2'>
                  <Label htmlFor='otp-email'>{t('onboarding.verificationCode')}</Label>
                  <OtpInput
                    id='otp-email'
                    value={watch('otp') || ''}
                    onChange={(value) => setValue('otp', value)}
                    error={!!errors.otp}
                  />
                  {errors.otp && (
                    <p className='text-destructive text-sm'>
                      {errors.otp.message}
                    </p>
                  )}
                </div>

                <Button
                  type='submit'
                  disabled={isSubmitting}
                  className='w-full'
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                      {t('onboarding.verifying')}
                    </>
                  ) : (
                    t('onboarding.verifyEmail')
                  )}
                </Button>
              </form>

              {/* Resend */}
              <ResendBar
                hint={t('onboarding.didntReceiveCode')}
                isSending={isSendingOtpEmail}
                cooldown={cooldownEmail}
                hasSent={otpSentEmail}
                onResend={resendOtp}
                t={t}
              />
            </CardContent>

            {/* Divider */}
            <div className='relative'>
              <div className='absolute inset-0 flex items-center'>
                <Separator className='w-full' />
              </div>
              <div className='relative flex justify-center text-xs uppercase'>
                <span className='bg-background text-muted-foreground rounded-2xl px-2'>
                  {t('onboarding.or')}
                </span>
              </div>
            </div>

            <CardFooter>
              <Button
                variant='ghost'
                size='sm'
                onClick={handleLogout}
                className='text-muted-foreground w-full'
              >
                <LogOut className='mr-2 h-4 w-4' />
                {t('onboarding.signOut')}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ResendBar({
  hint,
  isSending,
  cooldown,
  hasSent,
  onResend,
  t
}: {
  hint: string;
  isSending: boolean;
  cooldown: number;
  hasSent: boolean;
  onResend: () => void;
  t: (key: string) => string;
}) {
  return (
    <div className='bg-muted/30 flex items-center justify-between rounded-md border p-3'>
      <div className='flex items-center gap-2'>
        <div className='bg-primary/10 rounded-full p-1.5'>
          <Mail className='text-primary h-4 w-4' aria-hidden />
        </div>
        <p className='text-muted-foreground text-sm'>{hint}</p>
      </div>
      <Button
        variant='outline'
        size='sm'
        onClick={onResend}
        disabled={isSending || cooldown > 0}
        className='min-w-[140px] justify-center'
      >
        {isSending ? (
          <>
            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
            {t('onboarding.sending')}
          </>
        ) : cooldown > 0 ? (
          <>{t('onboarding.resendIn')} {cooldown}s</>
        ) : (
          <>
            <Send className='mr-2 h-4 w-4' />
            {hasSent ? t('onboarding.resendCode') : t('onboarding.sendCode')}
          </>
        )}
      </Button>
    </div>
  );
}
