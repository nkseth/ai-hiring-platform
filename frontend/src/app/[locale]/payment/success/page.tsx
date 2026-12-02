'use client';

import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Loader2, XCircle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from '@/components/providers/i18n-provider';
import confetti from 'canvas-confetti';

interface PaymentResult {
  success: boolean;
  planId?: string;
  sessionId?: string;
  error?: string;
}

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams();
  const { update } = useSession();
  const { t } = useTranslation();
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(true);
  const hasProcessedRef = useRef(false);

  const planId = searchParams.get('planId');
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    // Prevent processing multiple times
    if (hasProcessedRef.current) return;

    const processPaymentResult = async () => {
      hasProcessedRef.current = true;

      try {
        // Add a small delay to ensure session is stable
        await new Promise(resolve => setTimeout(resolve, 1000));

        if (planId && sessionId) {
          // Force session update to reflect new subscription status
          await update();

          setResult({
            success: true,
            planId,
            sessionId
          });

          // Trigger confetti
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });

          // Show success message only once
          toast.success(t('payment.success.success.toast'));
        } else {
          setResult({
            success: false,
            error: t('payment.success.failed.missingInfo')
          });
        }
      } catch (error) {
        setResult({
          success: false,
          error: t('payment.success.failed.processingError')
        });
      } finally {
        setIsProcessing(false);
      }
    };

    processPaymentResult();
  }, []); // Empty dependency array - only run once

  const handleContinue = () => {
    // Force a hard reload to ensure all app state is refreshed
    window.location.href = '/dashboard/overview';
  };

  if (isProcessing) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-md shadow-lg border-border bg-card">
          <CardHeader className="text-center space-y-4 pb-4">
            <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
            </div>
            <div className="space-y-2">
              <CardTitle className="text-2xl font-bold text-foreground">{t('payment.success.processing.title')}</CardTitle>
              <CardDescription className="text-base text-muted-foreground">
                {t('payment.success.processing.description')}
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md shadow-lg border-border bg-card">
        <CardHeader className="text-center space-y-4 pb-4">
          <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center ${result?.success ? 'bg-primary/10' : 'bg-destructive/10'
            }`}>
            {result?.success ? (
              <>
                <CheckCircle className="h-10 w-10 text-primary" />
                <div className="absolute -top-2 -right-2">
                  <Sparkles className="w-6 h-6 text-primary animate-pulse" />
                </div>
              </>
            ) : (
              <XCircle className="h-10 w-10 text-destructive" />
            )}
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl font-bold text-foreground">
              {result?.success ? t('payment.success.success.title') : t('payment.success.failed.title')}
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              {result?.success
                ? t('payment.success.success.description')
                : result?.error || t('payment.success.failed.description')
              }
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {result?.success && (
            <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('payment.success.success.planId')}:
                  </span>
                  <span className="font-mono text-sm text-foreground font-bold">
                    {result.planId}
                  </span>
                </div>
                {result.sessionId && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {t('payment.success.success.session')}:
                    </span>
                    <span className="font-mono text-xs text-foreground truncate max-w-[200px]">
                      {result.sessionId.slice(0, 20)}...
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
          <Button
            onClick={handleContinue}
            className="w-full"
            variant={result?.success ? 'default' : 'destructive'}
          >
            {result?.success ? t('payment.success.success.button') : t('payment.success.failed.button')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}