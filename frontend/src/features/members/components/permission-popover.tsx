'use client';

import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle } from 'lucide-react';

import { useSession } from 'next-auth/react';
import { updateMemberPermission } from '@/lib/actions/member';
import type { Member } from '@/types/member';
import { OptionPopover } from '@/components/option-popover';

interface PermissionPopoverProps {
  member: Member;
}

export function PermissionPopover({ member }: PermissionPopoverProps) {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;

  const isSelf = currentUserId === member.userId.toString();
  const isCreator = member.role.isCreator;
  const hasPermission = member.permission;
  const isMaintainer = member.role.isMaintainer;

  if (isCreator || isSelf || isMaintainer) {
    const StaticIcon = hasPermission ? CheckCircle2 : XCircle;
    const staticLabel = hasPermission ? 'Granted' : 'Restricted';

    return (
      <Badge variant='secondary' className='flex items-center gap-1'>
        <StaticIcon className='h-3 w-3' />
        {staticLabel}
      </Badge>
    );
  }

  const currentValue = hasPermission ? 'granted' : 'restricted';

  const options = [
    {
      label: 'Granted',
      value: 'granted',
      icon: CheckCircle2,
      color: 'text-green-500'
    },
    {
      label: 'Restricted',
      value: 'restricted',
      icon: XCircle,
      color: 'text-red-500'
    }
  ];

  const handlePermissionChange = async (val: string) => {
    // convert string back to boolean
    const newPerm = val === 'granted';
    if (newPerm === hasPermission) return;

    await updateMemberPermission(member.userId, newPerm);
  };

  return (
    <OptionPopover
      currentValue={currentValue}
      options={options}
      onValueChange={handlePermissionChange}
      successMessage={(val) =>
        val === 'granted'
          ? 'Permission granted successfully'
          : 'Permission restricted successfully'
      }
    />
  );
}
