'use client';

import type React from 'react';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { deleteEmailTemplate, setDefaultTemplate, unsetDefaultTemplate } from '@/lib/actions/email-template';
import { Edit, MoreVertical, Trash, Eye, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition, useEffect } from 'react';
import { toast } from 'sonner';
import { EditEmailTemplateDialog } from '../edit-email-template-dialog';
import { EmailTemplatePreviewDialog } from '../email-template-preview-dialog';
import type { EmailTemplate } from './columns';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

interface CellActionProps {
  data: EmailTemplate;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const [loading, setLoading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [pendingToast, setPendingToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    if (!isPending && pendingToast) {
      if (pendingToast.type === 'success') {
        toast.success(pendingToast.message);
      } else {
        toast.error(pendingToast.message);
      }
      setPendingToast(null);
    }
  }, [isPending, pendingToast]);

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deleteEmailTemplate(data.id);
      toast.success(t('emailTemplates.success.deleted') || 'Email template deleted successfully');
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t('emailTemplates.error.deleteFailed') || 'Something went wrong');
    } finally {
      setLoading(false);
      setOpen(false);
    }
  };

  const handleToggleDefault = async () => {
    try {
      setLoading(true);
      if (data.isDefault) {
        await unsetDefaultTemplate(data.id);
        startTransition(() => {
          router.refresh();
        });
        setPendingToast({ message: t('emailTemplates.success.defaultRemoved') || 'Default status removed', type: 'success' });
      } else {
        await setDefaultTemplate(data.id);
        startTransition(() => {
          router.refresh();
        });
        setPendingToast({ message: t('emailTemplates.success.defaultSet') || 'Template set as default', type: 'success' });
      }
    } catch (error: any) {
      toast.error(error.message || t('emailTemplates.error.updateFailed') || 'Failed to update default status');
    } finally {
      setLoading(false);
    }
  };

  const isWorking = loading || isPending;

  const canSetDefault = !!data.category && !data.isGlobal;

    return (
    <>
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        loading={loading}
        title={t('emailTemplates.delete.title') || 'Delete Email Template'}
        description={t('emailTemplates.delete.description') || 'Are you sure you want to delete this email template? This action cannot be undone.'}
      />

      {showEditDialog && (
        <EditEmailTemplateDialog
          template={data}
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
        />
      )}

      {showPreviewDialog && (
        <EmailTemplatePreviewDialog
          template={data}
          open={showPreviewDialog}
          onOpenChange={setShowPreviewDialog}
        />
      )}

      <div className='flex items-center gap-1'>
        {/* Inline text button — visible immediately, no dropdown needed */}
        {canSetDefault && (
          <Button
            variant={data.isDefault ? 'default' : 'outline'}
            size='sm'
            className={cn(
              'h-7 text-xs transition-colors min-w-[100px]',
              data.isDefault
                ? ''
                : 'text-muted-foreground hover:text-primary'
            )}
            onClick={handleToggleDefault}
            disabled={isWorking}
          >
            {isWorking ? (
              <Loader2 className='h-3 w-3 animate-spin' />
            ) : data.isDefault ? (
              t('emailTemplates.activeDefault') || 'Active Default'
            ) : (
              t('emailTemplates.setAsDefault') || 'Set as Default'
            )}
          </Button>
        )}

        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant='ghost' className='h-8 w-8 p-0'>
              <span className='sr-only'>Open menu</span>
              <MoreVertical className='h-4 w-4' />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuLabel>{t('emailTemplates.actions') || 'Actions'}</DropdownMenuLabel>

            <DropdownMenuItem onClick={() => setShowPreviewDialog(true)}>
              <Eye className='mr-2 h-4 w-4' /> {t('emailTemplates.preview.title') || 'Preview'}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
              <Edit className='mr-2 h-4 w-4' /> {t('emailTemplates.edit.title') || 'Edit'}
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => setOpen(true)}
              className='text-destructive'
            >
              <Trash className='mr-2 h-4 w-4' /> {t('emailTemplates.delete.title') || 'Delete'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
};
