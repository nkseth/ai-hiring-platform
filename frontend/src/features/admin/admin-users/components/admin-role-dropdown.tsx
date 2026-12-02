'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { ChevronDown, Loader2, Shield, User } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { updateAdminUser } from '@/lib/actions/admin/admin-user';

interface AdminRoleDropdownProps {
  user: {
    id: number;
    role: string;
    firstName: string;
    lastName: string;
  };
}

export function AdminRoleDropdown({ user }: AdminRoleDropdownProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const isAdmin = user.role === 'ADMIN';

  const handleRoleChange = async (newRole: 'ADMIN' | 'USER') => {
    if (isLoading || newRole === user.role) return;

    try {
      setIsLoading(true);
      const action = newRole === 'ADMIN' ? 'promoted to admin' : 'changed to user';
      
      const result = await updateAdminUser(user.id, { role: newRole });
      
      if (result.success) {
        // Show custom success message since the generic one might not be as descriptive
        toast.success(`${user.firstName} ${user.lastName} ${action} successfully`);
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to change user role');
      }
    } catch (error: any) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleInfo = () => {
    if (isAdmin) {
      return {
        label: 'Admin',
        color: 'bg-red-100 text-red-800 hover:bg-red-200 border-red-200',
        icon: Shield
      };
    } else {
      return {
        label: 'User',
        color: 'bg-gray-100 text-gray-800 hover:bg-gray-200 border-gray-200',
        icon: User
      };
    }
  };

  const roleInfo = getRoleInfo();
  const Icon = roleInfo.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={isLoading}>
        <Badge
          variant='secondary'
          className={`cursor-pointer transition-colors ${roleInfo.color} flex items-center gap-1`}
        >
          {isLoading && <Loader2 className='h-3 w-3 animate-spin' />}
          {!isLoading && <Icon className='h-3 w-3' />}
          <span className='truncate'>{roleInfo.label}</span>
          {!isLoading && <ChevronDown className='h-3 w-3 flex-shrink-0' />}
        </Badge>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' className='w-28'>
        <DropdownMenuItem
          onClick={() => handleRoleChange('ADMIN')}
          className={`cursor-pointer ${isAdmin ? 'bg-muted' : ''}`}
          disabled={isLoading}
        >
          <Shield className='mr-2 h-4 w-4' />
          <span>Admin</span>
          {isAdmin && <span className='ml-auto text-xs'>✓</span>}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleRoleChange('USER')}
          className={`cursor-pointer ${!isAdmin ? 'bg-muted' : ''}`}
          disabled={isLoading}
        >
          <User className='mr-2 h-4 w-4' />
          <span>User</span>
          {!isAdmin && <span className='ml-auto text-xs'>✓</span>}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
