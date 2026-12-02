'use client';

import {
  Clock,
  Shield,
  CheckCircle,
  FileCheck,
  FileX,
  AlertTriangle
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';
import type { VerificationStatus } from '../types';

interface VerificationTimelineProps {
  status: VerificationStatus;
}

export const VerificationTimeline = ({ status }: VerificationTimelineProps) => {
  const { t } = useTranslation();
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <Clock className='h-5 w-5' />
          {t('verification.timeline.title')}
        </CardTitle>
        <CardDescription>
          {t('verification.timeline.description')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {status.verificationRequest ? (
          <div className='space-y-6'>
            {/* Timeline Item: Application Submitted */}
            <div className='group relative flex items-start gap-4'>
              <div className='flex flex-shrink-0 flex-col items-center'>
                <div className='flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg ring-4 ring-blue-50'>
                  <Shield className='h-5 w-5 text-white' />
                </div>
                <div className='mt-2 h-12 w-px bg-gradient-to-b from-blue-200 to-transparent'></div>
              </div>
              <div className='min-w-0 flex-1 pb-6'>
                <div className='flex items-center justify-between'>
                  <h3 className='font-semibold'>{t('verification.timeline.events.applicationSubmitted.title')}</h3>
                  <Badge variant='secondary' className='text-xs'>
                    {t('verification.timeline.events.applicationSubmitted.badge')}
                  </Badge>
                </div>
                <p className='text-muted-foreground mt-1 text-sm'>
                  {t('verification.timeline.events.applicationSubmitted.description')}
                </p>
                <p className='text-muted-foreground mt-2 text-xs'>
                  {new Date(
                    status.verificationRequest.submittedAt
                  ).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>

            {/* Timeline Items: Document Reviews */}
            {status.verificationRequest.documentReviews
              .filter((r) => r.reviewedAt)
              .map((review, index, filteredReviews) => (
                <div
                  key={review.id}
                  className='group relative flex items-start gap-4'
                >
                  <div className='flex flex-shrink-0 flex-col items-center'>
                    <div
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-full shadow-lg ring-4 transition-all duration-200',
                        review.status === 'APPROVED'
                          ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 ring-emerald-50'
                          : 'bg-gradient-to-br from-red-500 to-red-600 ring-red-50'
                      )}
                    >
                      {review.status === 'APPROVED' ? (
                        <FileCheck className='h-5 w-5 text-white' />
                      ) : (
                        <FileX className='h-5 w-5 text-white' />
                      )}
                    </div>
                    {index < filteredReviews.length - 1 && (
                      <div
                        className={cn(
                          'mt-2 h-12 w-px bg-gradient-to-b',
                          review.status === 'APPROVED'
                            ? 'from-emerald-200 to-gray-200'
                            : 'from-red-200 to-gray-200'
                        )}
                      ></div>
                    )}
                  </div>
                  <div className='min-w-0 flex-1 pb-6'>
                    <div className='flex items-center justify-between'>
                      <h3 className='font-semibold text-gray-900'>
                        {review.documentName}
                      </h3>
                      <Badge
                        variant={
                          review.status === 'APPROVED'
                            ? 'default'
                            : 'destructive'
                        }
                        className='text-xs'
                      >
                        {review.status}
                      </Badge>
                    </div>
                    <p className='mt-1 text-sm text-gray-600'>
                      {review.status === 'APPROVED'
                        ? t('verification.timeline.events.documentApproved')
                        : t('verification.timeline.events.documentRejected')}
                    </p>
                    {review.rejectionReason && (
                      <div className='mt-2 rounded-md border border-red-200 bg-red-50 p-3'>
                        <p className='text-xs text-red-700'>
                          <strong>{t('verification.timeline.events.rejectionReason')}</strong>{' '}
                          {review.rejectionReason}
                        </p>
                      </div>
                    )}
                    <p className='mt-2 text-xs text-gray-500'>
                      {t('verification.timeline.events.reviewedOn')}{' '}
                      {new Date(
                        review.reviewedAt as string
                      ).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              ))}

            {/* Timeline Item: Final Status */}
            {status.status === 'APPROVED' && (
              <div className='group relative flex items-start gap-4'>
                <div className='flex flex-shrink-0 flex-col items-center'>
                  <div className='flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg ring-4 ring-emerald-50'>
                    <CheckCircle className='h-5 w-5 text-white' />
                  </div>
                </div>
                <div className='min-w-0 flex-1'>
                  <div className='flex items-center justify-between'>
                    <h3 className='font-semibold text-gray-900'>
                      {t('verification.timeline.events.organizationVerified.title')}
                    </h3>
                    <Badge
                      variant='default'
                      className='bg-emerald-500 text-xs'
                    >
                      {t('verification.timeline.events.organizationVerified.badge')}
                    </Badge>
                  </div>
                  <p className='mt-1 text-sm text-gray-600'>
                    {t('verification.timeline.events.organizationVerified.description')}
                  </p>
                  <p className='mt-2 text-xs text-gray-500'>
                    {t('verification.timeline.events.completedOn')}{' '}
                    {new Date(
                      status.verificationRequest.reviewedAt as string
                    ).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className='text-muted-foreground flex flex-col items-center justify-center py-8 text-center'>
            <AlertTriangle className='mb-2 h-12 w-12 text-amber-500' />
            <p className='text-lg font-semibold'>
              {t('verification.timeline.noTimeline')}
            </p>
            <p className='text-sm'>
              {t('verification.timeline.noTimelineDescription')}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
