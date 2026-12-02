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
import { deleteJobRequest } from '@/lib/actions/job-request';
import type { JobRequest } from '@/types/job-request';
import { JobRequestStatus } from '@/types/job-request';
import { MoreVertical, Trash, Eye } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/auth-store';
import { LocaleLink } from '@/components/locale-link';
import { usePermissions } from '@/hooks/use-permissions';

interface JobRequestActionCellProps {
  data: JobRequest;
}

export const JobRequestActionCell: React.FC<JobRequestActionCellProps> = ({ data }) => {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { user } = useAuthStore();
  const { hasPermission, isPlatformAdmin } = usePermissions();

  const isRequester = user?.id === data.createdBy.toString();
  // RBAC: check jobs write permission (replaces legacy isCreator/isMaintainer check)
  const isCreatorOrMaintainer = isPlatformAdmin || hasPermission('jobs', 'write');
  
  // Can delete if: 
  // 1. Requester and status is DRAFT or REJECTED
  // 2. User with jobs:write and status is not PUBLISHED
  const canDelete = 
    (isRequester && (data.status === JobRequestStatus.DRAFT || data.status === JobRequestStatus.REJECTED)) ||
    (isCreatorOrMaintainer && data.status !== JobRequestStatus.PUBLISHED);

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deleteJobRequest(data.id);
      toast.success('Job request deleted successfully');
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete job request');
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
        title='Delete Job Request'
        description='Are you sure you want to delete this job request? This action cannot be undone.'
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

          <LocaleLink href={`/dashboard/job-requests/${data.id}`}>
            <DropdownMenuItem>
              <Eye className='mr-2 h-4 w-4' /> View Details
            </DropdownMenuItem>
          </LocaleLink>

          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpen(true)}>
                <Trash className='mr-2 h-4 w-4' /> Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
