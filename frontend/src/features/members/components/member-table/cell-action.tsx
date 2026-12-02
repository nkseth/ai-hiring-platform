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
import { deleteMember, updateMemberPermission } from '@/lib/actions/member';
import { MoreVertical, Trash, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSession } from 'next-auth/react';
import type { Member } from '@/types/member';

interface CellActionProps {
  data: Member;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;

  // Don't allow users to delete themselves or the creator
  const isSelf = currentUserId === data.userId.toString();
  const isCreator = data.role.isCreator;

  const togglePermission = async () => {
    if (isSelf || isCreator) {
      toast.error('Cannot modify your own permissions or creator permissions');
      return;
    }

    try {
      setLoading(true);
      await updateMemberPermission(data.userId, !data.permission);
      toast.success(
        `Permission ${data.permission ? 'restricted' : 'granted'} successfully`
      );
      router.refresh();
    } catch (error: any) {
      console.error('Error updating permission:', error);
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deleteMember(data.userId);
      toast.success('Member removed successfully');
      router.refresh();
    } catch (error: any) {
      console.error('Error deleting member:', error);
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setOpen(false);
    }
  };

  const getMemberName = () => {
    return (
      `${data.user.firstName} ${data.user.lastName}`.trim() || data.user.email
    );
  };

  return (
    <>
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        loading={loading}
        title='Remove Member'
        description={`Are you sure you want to remove ${getMemberName()} from your organization? This action cannot be undone.`}
      />
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='h-8 w-8 p-0' disabled={loading}>
            <span className='sr-only'>Open menu</span>
            <MoreVertical className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-48'>
          <DropdownMenuLabel>Actions</DropdownMenuLabel>

          <DropdownMenuItem
            onClick={togglePermission}
            disabled={loading || isSelf || isCreator}
            className={
              isSelf || isCreator
                ? 'cursor-not-allowed opacity-50'
                : 'cursor-pointer'
            }
          >
            {data.permission ? (
              <>
                <ShieldAlert className='mr-2 h-4 w-4' /> Restrict Permissions
              </>
            ) : (
              <>
                <ShieldCheck className='mr-2 h-4 w-4' /> Grant Permissions
              </>
            )}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => setOpen(true)}
            disabled={loading || isSelf || isCreator}
            className={`${
              isSelf || isCreator
                ? 'cursor-not-allowed opacity-50'
                : 'text-destructive focus:text-destructive cursor-pointer'
            }`}
          >
            <Trash className='mr-2 h-4 w-4' />
            Remove Member
          </DropdownMenuItem>

          {(isSelf || isCreator) && (
            <div className='text-muted-foreground px-2 py-1 text-xs'>
              {isSelf ? 'Cannot modify yourself' : 'Cannot modify creator'}
            </div>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
