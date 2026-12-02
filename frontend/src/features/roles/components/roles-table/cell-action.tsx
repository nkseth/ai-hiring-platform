'use client';

import type React from 'react';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { deleteRole } from '@/lib/actions/rbac';
import { Edit, MoreVertical, Trash, Eye } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { EditRoleDialog } from '../edit-role-dialog';
import { ViewRoleDialog } from '../view-role-dialog';
import type { Role } from '@/lib/actions/rbac';
import { useTranslation } from '@/components/providers/i18n-provider';

interface CellActionProps {
  data: Role;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const router = useRouter();

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deleteRole(data.id);
      toast.success(t('roles.roleDeletedSuccess'));
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t('common.somethingWentWrong'));
    } finally {
      setLoading(false);
      setOpen(false);
    }
  };

  return (
    <>
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        loading={loading}
        title={t('roles.deleteRole')}
        description={t('roles.deleteRoleConfirm')}
      />

      {showEditDialog && (
        <EditRoleDialog
          role={data}
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
        />
      )}

      {showViewDialog && (
        <ViewRoleDialog
          role={data}
          open={showViewDialog}
          onOpenChange={setShowViewDialog}
        />
      )}

      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='h-8 w-8 p-0'>
            <span className='sr-only'>Open menu</span>
            <MoreVertical className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuLabel>{t('roles.actions')}</DropdownMenuLabel>

          <DropdownMenuItem onClick={() => setShowViewDialog(true)}>
            <Eye className='mr-2 h-4 w-4' /> {t('roles.view')}
          </DropdownMenuItem>

          {!data.isGlobal && (
            <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
              <Edit className='mr-2 h-4 w-4' /> {t('roles.edit')}
            </DropdownMenuItem>
          )}

          {!data.isGlobal && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setOpen(true)}
                className='text-destructive'
              >
                <Trash className='mr-2 h-4 w-4' /> {t('roles.delete')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
