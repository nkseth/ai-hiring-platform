'use client';

import { Shield, User } from 'lucide-react';
import { updateAdminUser } from '@/lib/actions/admin/admin-user';
import { OptionPopover } from '@/components/option-popover';

interface AdminRolePopoverProps {
  user: {
    id: number;
    role: string;
    firstName: string;
    lastName: string;
  };
}

const roleOptions = [
  {
    label: 'Admin',
    value: 'ADMIN',
    icon: Shield,
    color: 'bg-red-100 text-red-800 hover:bg-red-200 border-red-200'
  },
  {
    label: 'User',
    value: 'USER',
    icon: User,
    color: 'bg-gray-100 text-gray-800 hover:bg-gray-200 border-gray-200'
  }
];

export function AdminRolePopover({ user }: AdminRolePopoverProps) {
  const handleRoleChange = async (newRole: string) => {
    const result = await updateAdminUser(user.id, { role: newRole });
    
    if (!result.success) {
      // Throw an error so OptionPopover can catch it and show the error toast
      throw new Error(result.error || 'Failed to change user role');
    }
  };

  const getSuccessMessage = (newRole: string) => {
    const action =
      newRole === 'ADMIN' ? 'promoted to admin' : 'changed to user';
    return `${user.firstName} ${user.lastName} ${action} successfully`;
  };

  return (
    <OptionPopover
      currentValue={user.role}
      options={roleOptions}
      onValueChange={handleRoleChange}
      successMessage={getSuccessMessage}
      errorMessage='Failed to change user role'
    />
  );
}
