'use client';

import type React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { cancelBulkAction } from '@/lib/actions/bulk-operations';
import type { BulkActionResponse } from '@/lib/actions/bulk-operations';
import { MoreVertical, Eye, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { AlertModal } from '@/components/modal/alert-modal';
import { LocaleLink } from '@/components/locale-link';
import { useTranslation } from '@/components/providers/i18n-provider';

interface CellActionProps {
  data: BulkActionResponse;
  jobId: number;
}

export const CellAction: React.FC<CellActionProps> = ({ data, jobId }) => {
  const [loading, setLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();

  const canCancel =
    data.status === 'PENDING' ||
    data.status === 'QUEUED' ||
    data.status === 'IN_PROGRESS';

  const onCancelConfirm = async () => {
    try {
      setLoading(true);
      const result = await cancelBulkAction(data.id);
      if (result.success) {
        toast.success(t('bulkActions.actions.cancel') + 'led successfully');
        router.refresh();
      } else {
        toast.error(
          typeof result.error === 'string'
            ? result.error
            : t('bulkActions.error.cancelFailed') || 'Failed to cancel bulk action'
        );
      }
    } catch (error: any) {
      toast.error(error.message || t('bulkActions.error.generic') || 'An error occurred');
    } finally {
      setLoading(false);
      setShowCancelModal(false);
    }
  };

  return (
    <>
      <AlertModal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={onCancelConfirm}
        loading={loading}
        title={t('bulkActions.actions.cancel') + ' Bulk Action'}
        description={t('bulkActions.cancelDescription') || 'Are you sure you want to cancel this bulk action? This cannot be undone.'}
      />

      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='h-8 w-8 p-0'>
            <span className='sr-only'>Open menu</span>
            <MoreVertical className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuLabel>{t('bulkActions.actions')}</DropdownMenuLabel>

          <LocaleLink href={`/dashboard/jobs/${jobId}/bulk-actions/${data.id}`}>
            <DropdownMenuItem>
              <Eye className='mr-2 h-4 w-4' /> {t('bulkActions.details.title')}
            </DropdownMenuItem>
          </LocaleLink>

          {canCancel && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setShowCancelModal(true)}
                className='text-red-600 dark:text-red-400'
              >
                <XCircle className='mr-2 h-4 w-4' /> {t('bulkActions.actions.cancel')} Action
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
