'use client';

import { RefreshCw, Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/components/providers/i18n-provider';
import type { VerificationStatus } from '../types';
import { getStatusInfo } from '../config/status-config';
import { RefreshButton } from '@/components/verification/refresh-button';

interface VerificationHeaderProps {
  status: VerificationStatus;
  onRefresh: () => void;
  isLoading?: boolean;
}

export const VerificationHeader = ({ status, onRefresh, isLoading = false }: VerificationHeaderProps) => {
  const { t } = useTranslation();
  const statusInfo = getStatusInfo(status.status, t);
  const stats = status.documentStats || {
    total: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    pending: 0,
    notSubmitted: 0
  };

  return (
    <div className='relative overflow-hidden rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 p-8 text-white shadow-lg'>
      <div className='absolute -top-16 -right-16 h-48 w-48 rounded-full bg-white/10' />
      <div className='absolute -bottom-24 -left-12 h-48 w-48 rounded-full bg-white/10' />
      
      {/* Loading overlay */}
      {isLoading && (
        <div className='absolute inset-0 bg-black/20 backdrop-blur-sm z-20 flex items-center justify-center'>
          <div className='flex items-center gap-3 text-white'>
            <RefreshCw className='h-6 w-6 animate-spin' />
            <span className='text-lg font-medium'>{t('verification.header.refreshing')}</span>
          </div>
        </div>
      )}
      
      <div className={`relative z-10 transition-opacity duration-200 ${isLoading ? 'opacity-50' : 'opacity-100'}`}>
        <div className='flex items-center gap-4'>
          <div>
            <h1 className='text-3xl font-bold tracking-tight'>
              {statusInfo.title}
            </h1>
            <p className='text-lg text-blue-100'>
              {statusInfo.description}
            </p>
          </div>
        </div>
        <div className='mt-6 flex items-center justify-between'>
         
          <RefreshButton onRefresh={onRefresh} />
        </div>
        
        {/* Quick Stats */}
        {stats.total > 0 && (
          <div className='mt-6 rounded-xl bg-white/10 backdrop-blur-sm p-4'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-3'>
                <div className='flex h-8 w-8 items-center justify-center rounded-lg bg-white/20'>
                  <Shield className='h-4 w-4 text-white' />
                </div>
                <div>
                  <p className='text-sm font-medium text-white'>
                    {t('verification.header.verificationStatus')}
                  </p>
                  <p className='text-xs text-blue-100'>
                    {stats.approved === stats.total && stats.notSubmitted === 0
                      ? t('verification.header.allDocumentsApproved')
                      : `${stats.notSubmitted + stats.pending + stats.rejected} ${t('verification.header.documentsRemaining')}`}
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  stats.approved === stats.total && stats.notSubmitted === 0 ? 'default' : 'secondary'
                }
                className='text-xs'
              >
                {stats.approved === stats.total && stats.notSubmitted === 0
                  ? t('verification.header.complete')
                  : t('verification.header.inProgress')}
              </Badge>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
