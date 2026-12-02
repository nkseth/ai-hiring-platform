'use client';

import { Badge } from '@/components/ui/badge';

import { Clock, CheckCircle, XCircle } from 'lucide-react';

import { updateInviteStatus } from '@/lib/actions/member';
import { OptionPopover } from '@/components/option-popover';
import { Invite } from '@/types/invite';

export function StatusPopover({ invite }: { invite: Invite }) {
  const currentStatus = invite.status?.toLowerCase() || 'pending';

  const options = [
    {
      label: 'Pending',
      value: 'pending',
      icon: Clock,
      color: 'text-yellow-500'
    },
    {
      label: 'Cancelled',
      value: 'cancelled',
      icon: XCircle,
      color: 'text-red-500'
    }
  ];

  // If status is JOINED, show as static badge
  if (currentStatus === 'joined') {
    return (
      <Badge variant='outline' className='flex items-center gap-1'>
        <CheckCircle className='h-3 w-3 text-green-500' />
        Joined
      </Badge>
    );
  }

  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === currentStatus) return;
    await updateInviteStatus(Number(invite.id), newStatus.toUpperCase());
  };

  return (
    <OptionPopover
      currentValue={currentStatus}
      options={options}
      onValueChange={handleStatusChange}
      successMessage={(val) => `Invite status updated to ${val}`}
    />
  );
}
