'use client';

import { useTranslation } from '@/components/providers/i18n-provider';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { CheckCircle2, XCircle } from 'lucide-react';

interface VerificationBadgeProps {
  verified?: boolean;
}

export function VerificationBadge({ verified }: VerificationBadgeProps) {
  const { t } = useTranslation();

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {verified ? (
            <CheckCircle2 className='h-4 w-4 text-green-500' />
          ) : (
            <XCircle className='h-4 w-4 text-red-500' />
          )}
        </TooltipTrigger>
        <TooltipContent>
          <p>
            {verified
              ? t('sidebar.verifiedOrganization')
              : t('sidebar.unverifiedOrganization')}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
