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

import { Edit, Key, MoreVertical, Trash, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { GenerateCredentialsDialog } from '../gennerate-credentials';
import { GeneratePasswordDialog } from '../generate-password-dialog';
import { EditUserDialog } from '../edit-user-dialog';
import { deleteAdminUser } from '@/lib/actions/admin/admin-user';

interface CellActionProps {
  data: any;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const [showGenerateCredentialsDialog, setShowGenerateCredentialsDialog] =
    useState(false);
  const [showGeneratePasswordDialog, setShowGeneratePasswordDialog] =
    useState(false);
  const router = useRouter();

  const onConfirm = async () => {
    try {
      setLoading(true);
      const result = await deleteAdminUser(data.id);
      
      if (result.success) {
        toast.success('Admin user deleted successfully');
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to delete admin user');
      }
    } catch (error: any) {
      toast.error('An unexpected error occurred');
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
        title='Delete Admin User'
        description='Are you sure you want to delete this admin user? This action cannot be undone.'
      />

      <GenerateCredentialsDialog
        open={showGenerateCredentialsDialog}
        onOpenChange={setShowGenerateCredentialsDialog}
        data={{
          email: data.email,
          phone: data.phone,
          firstName: data.firstName,
          lastName: data.lastName
        }}
      />

      <GeneratePasswordDialog
        open={showGeneratePasswordDialog}
        onOpenChange={setShowGeneratePasswordDialog}
        user={{
          id: data.id,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email
        }}
        onSuccess={() => router.refresh()}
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

          <EditUserDialog
            user={{
              id: data.id,
              email: data.email,
              phone: data.phone,
              firstName: data.firstName,
              lastName: data.lastName
            }}
            onSuccess={() => router.refresh()}
            trigger={
              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <Edit className='mr-2 h-4 w-4' /> Edit
              </DropdownMenuItem>
            }
          />

          <DropdownMenuItem
            onClick={() => setShowGeneratePasswordDialog(true)}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Generate Password
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => setShowGenerateCredentialsDialog(true)}
          >
            <Key className='mr-2 h-4 w-4' /> Generate Temp Login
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
