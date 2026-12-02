'use client';

import { FileText, CheckCircle } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useTranslation } from '@/components/providers/i18n-provider';
import type { VerificationStatus } from '../types';

interface RequiredDocumentsProps {
  status: VerificationStatus;
}

export const RequiredDocuments = ({ status }: RequiredDocumentsProps) => {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('verification.requiredDocuments.title')}</CardTitle>
        <CardDescription>
          {t('verification.requiredDocuments.description')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!status.requiredDocuments ||
          status.requiredDocuments.length === 0 ? (
          <div className='text-muted-foreground flex flex-col items-center justify-center py-8 text-center'>
            <CheckCircle className='mb-2 h-10 w-10 text-emerald-500' />
            <p className='text-lg font-semibold'>
              {t('verification.requiredDocuments.noDocuments')}
            </p>
            <p className='text-sm'>
              {t('verification.requiredDocuments.noDocumentsDescription')}
            </p>
          </div>
        ) : (
          <ul className='space-y-3'>
            {status.requiredDocuments.map((doc) => (
              <li
                key={doc.id}
                className='flex items-center justify-between gap-3 rounded-md border p-3'
              >
                <div className='flex min-w-0 flex-1 items-center gap-3'>
                  <FileText className='h-5 w-5 flex-shrink-0' />
                  <div className='min-w-0 flex-1'>
                    <p className='truncate font-medium'>{doc.name}</p>
                    <p className='text-muted-foreground truncate text-xs'>
                      {doc.description}
                      {doc.allowedFormats && doc.allowedFormats.length > 0 && (
                        <span className='block text-muted-foreground text-xs mt-1'>
                          {t('verification.requiredDocuments.allowedFormats')}{' '}
                          {doc.allowedFormats.join(', ')}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className='flex-shrink-0'>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Badge
                          variant={
                            status.verificationRequest?.documentReviews?.find(
                              (r) => r.documentName === doc.name
                            )?.status === 'APPROVED'
                              ? 'default'
                              : status.verificationRequest?.documentReviews?.find(
                                (r) => r.documentName === doc.name
                              )?.status === 'REJECTED'
                                ? 'destructive'
                                : 'secondary'
                          }
                          className='max-w-[120px] truncate'
                        >
                          {(() => {
                            const reviewStatus = status.verificationRequest?.documentReviews?.find(
                              (r) => r.documentName === doc.name
                            )?.status;

                            switch (reviewStatus) {
                              case 'APPROVED':
                                return t('verification.requiredDocuments.statuses.approved');
                              case 'REJECTED':
                                return t('verification.requiredDocuments.statuses.rejected');
                              case 'PENDING':
                                return t('verification.requiredDocuments.statuses.submitted');
                              default:
                                return t('verification.requiredDocuments.statuses.notSubmitted');
                            }
                          })()}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className='max-w-xs break-words'>
                          {status.verificationRequest?.documentReviews?.find(
                            (r) => r.documentName === doc.name
                          )?.rejectionReason || t('verification.requiredDocuments.noFeedback')}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
