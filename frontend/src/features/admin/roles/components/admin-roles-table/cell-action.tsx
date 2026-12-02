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
import { deleteAdminRole } from '@/lib/actions/admin/rbac';
import { Edit, MoreVertical, Trash, Eye } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { EditAdminRoleDialog } from '../edit-admin-role-dialog';
import { ViewRoleDialog } from '@/features/roles/components/view-role-dialog';
import type { Role } from '@/lib/actions/rbac';
import { useTranslation } from '@/components/providers/i18n-provider';

interface CellActionProps {
  data: Role;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [openAlert, setOpenAlert] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showView, setShowView] = useState(false);
  const router = useRouter();

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deleteAdminRole(data.id);
      toast.success(t('roles.globalRoleDeletedSuccess'));
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t('common.somethingWentWrong'));
    } finally {
      setLoading(false);
      setOpenAlert(false);
    }
  };

  return (
    <>
      <AlertModal
        isOpen={openAlert}
        onClose={() => setOpenAlert(false)}
        onConfirm={onConfirm}
        loading={loading}
        title={t('roles.deleteGlobalRole')}
        description={t('roles.deleteGlobalRoleConfirm')}
      />

      {showEdit && (
        <EditAdminRoleDialog
          role={data}
          open={showEdit}
          onOpenChange={setShowEdit}
        />
      )}

      {showView && (
        <ViewRoleDialog
          role={data}
          open={showView}
          onOpenChange={setShowView}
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

          <DropdownMenuItem onClick={() => setShowView(true)}>
            <Eye className='mr-2 h-4 w-4' /> {t('roles.view')}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => setShowEdit(true)}>
            <Edit className='mr-2 h-4 w-4' /> {t('roles.edit')}
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setOpenAlert(true)}
            className='text-destructive'
          >
            <Trash className='mr-2 h-4 w-4' /> {t('roles.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
