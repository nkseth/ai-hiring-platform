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

import { Edit, MoreVertical, Trash, Eye, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import type { Organization } from './columns';
import { deleteOrganization } from '@/lib/actions/admin/admin-organization';

import { EditOrganizationDialog } from '../edit-admin-organization-dialog';
import { OrganizationViewDialog } from '../view-organization/view-organization-dialog';
import { VerifyOrganizationDialog } from '../verify-direct-organization-dialog';

interface CellActionProps {
  data: Organization;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showVerifyDialog, setShowVerifyDialog] = useState(false);
  const router = useRouter();

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deleteOrganization(data.id);
      toast.success('Organization deleted successfully');
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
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
        title='Delete Organization'
        description='Are you sure you want to delete this organization? This action cannot be undone.'
      />

      {showEditDialog && (
        <EditOrganizationDialog
          organization={data}
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
        />
      )}

      {showViewDialog && (
        <OrganizationViewDialog
          organization={data}
          open={showViewDialog}
          onOpenChange={setShowViewDialog}
        >
          <div />
        </OrganizationViewDialog>
      )}

      <VerifyOrganizationDialog
        organizationId={data.id}
        organizationName={data.name}
        open={showVerifyDialog}
        onOpenChange={setShowVerifyDialog}
      />


      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='h-8 w-8 p-0'>
            <span className='sr-only'>Open menu</span>
            <MoreVertical className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuLabel>Actions</DropdownMenuLabel>

          <DropdownMenuItem onClick={() => setShowViewDialog(true)}>
            <Eye className='mr-2 h-4 w-4' /> View Details
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
            <Edit className='mr-2 h-4 w-4' /> Edit
          </DropdownMenuItem>

           <DropdownMenuItem onClick={() => setShowVerifyDialog(true)}>
            <CheckCircle className='mr-2 h-4 w-4' /> Verify Organization
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => setOpen(true)}
            className='text-destructive'
          >
            <Trash className='mr-2 h-4 w-4' /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
