'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle, ArrowLeft, Home } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

export default function PaymentCancelledPage() {
  const router = useRouter();
  const { t } = useTranslation();

  const handleBackToDashboard = () => {
    router.push('/dashboard/overview');
  };

  const handleTryAgain = () => {
    router.back();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md shadow-lg border-border bg-card">
        <CardHeader className="text-center space-y-4 pb-4">
          <div className="mx-auto w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center">
            <XCircle className="h-10 w-10 text-destructive" />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl font-bold text-foreground">{t('payment.cancelled.title')}</CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              {t('payment.cancelled.description')}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 bg-destructive/5 rounded-lg border border-destructive/10">
            <p className="text-sm text-destructive text-center">
              {t('payment.cancelled.info')}
            </p>
          </div>

          <div className="space-y-3">
            <Button
              onClick={handleTryAgain}
              className="w-full"
              variant="default"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t('payment.cancelled.tryAgain')}
            </Button>

            <Button
              onClick={handleBackToDashboard}
              className="w-full"
              variant="outline"
            >
              <Home className="h-4 w-4 mr-2" />
              {t('payment.cancelled.backToDashboard')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}