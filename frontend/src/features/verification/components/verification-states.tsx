
'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import PageContainer from '@/components/layout/page-container';
import { useTranslation } from '@/components/providers/i18n-provider';
import { RefreshButton } from '@/components/verification/refresh-button';

interface VerificationErrorProps {
  error: string;
  onRefresh: () => void;
}

export const VerificationError = ({ error, onRefresh }: VerificationErrorProps) => {
  const { t } = useTranslation();
  
  return (
    <PageContainer>
      <div className='w-full'>
        <div className='mb-4'>
          <h1 className='text-2xl font-bold tracking-tight'>{t('verification.errors.title')}</h1>
          <p className='text-muted-foreground'>{t('verification.errors.description')}</p>
        </div>
        <Card className='mt-4'>
          <CardHeader>
            <CardTitle className='text-red-500'>
              {t('verification.errors.failedToLoad')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error}</p>
            <div className='mt-4'>
              <RefreshButton onRefresh={onRefresh} />
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
};

export const VerificationLoading = () => {
  return (
     <PageContainer>
        <div className="flex h-dvh w-full flex-col gap-4 animate-pulse p-6">
        {/* Top box (40% height) */}
        <div className="h-[40%] w-full rounded-xl bg-muted" />

        {/* Bottom box (60% height) */}
        <div className="h-[60%] w-full rounded-xl bg-muted" />
      </div>
    </PageContainer>
  );
};
