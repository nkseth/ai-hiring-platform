'use client';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Mail, Calendar } from 'lucide-react';
import { CellAction } from './cell-action';
import { RolePopover } from '../role-popover';

// Define the Member type to match your data structure
interface MemberRole {
  id: number;
  name: string;
  description?: string;
  permissions: Array<{
    id: number;
    service: string;
    actions: string[];
  }>;
  isGlobal: boolean;
}

interface MemberOrgRole {
  isMember: boolean;
  isMaintainer: boolean;
  isCreator: boolean;
}

interface Member {
  id: number;
  orgId: number;
  userId: number;
  createdAt: string;
  updatedAt: string;
  role: MemberOrgRole;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    avatar: string | null;
    rbacRole?: MemberRole;
  };
}

// Helper function to safely format date
function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A';

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return 'Invalid date';
  }
}

// Helper function to get full name safely
export function getFullName(firstName?: string, lastName?: string): string {
  const first = firstName?.trim() || '';
  const last = lastName?.trim() || '';
  const fullName = `${first} ${last}`.trim();
  return fullName || 'Unknown User';
}

export const columns: ColumnDef<Member>[] = [
  {
    id: 'user',
    accessorKey: 'user',
    header: ({ column }: { column: Column<Member, unknown> }) => (
      <DataTableColumnHeader column={column} title='Member' />
    ),
    cell: ({ row }) => {
      const user = row.getValue<Member['user']>('user');
      if (!user)
        return <div className='text-muted-foreground'>Unknown User</div>;

      const fullName = getFullName(user.firstName, user.lastName);

      return (
        <div className='flex min-w-0 items-center gap-3'>
          <UserAvatarProfile
            user={{
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              avatar: user.avatar
            }}
            className='h-8 w-8 flex-shrink-0'
          />
          <div className='min-w-0 flex-1'>
            <div className='truncate font-medium' title={fullName}>
              {fullName}
            </div>
          
          </div>
        </div>
      );
    },
    enableColumnFilter: false, 
    enableSorting: false,
    minSize: 200,
    size: 250,
    meta: {
      label: 'User'
    },
  },
  {
    id: 'email',
    accessorFn: (row) => row.user?.email || '',
    header: ({ column }: { column: Column<Member, unknown> }) => (
      <DataTableColumnHeader column={column} title='Email' />
    ),
    cell: ({ row }) => {
      const email = row.getValue<string>('email');
      if (!email) return <div className='text-muted-foreground'>N/A</div>;

      return (
        <div className='flex items-center'>
          <Mail className='text-muted-foreground mr-2 h-4 w-4 flex-shrink-0' />
          <span className='truncate' title={email}>
            {email}
          </span>
        </div>
      );
    },
    enableSorting: true,
    enableColumnFilter: false, // Disable since covered by global search
    minSize: 180,
    size: 220,
    meta: {
      label: 'Email'
    },
  },
  {
    id: 'role',
    accessorKey: 'role',
    header: ({ column }: { column: Column<Member, unknown> }) => (
      <DataTableColumnHeader column={column} title='Role' />
    ),
    cell: ({ row }) => {
      const member = row.original;
      return <RolePopover member={member} />;
    },
    enableSorting: true,
    enableColumnFilter: true,
    meta: {
      label: 'Role',
      variant: 'multiSelect'
    },
    minSize: 120,
    size: 140
  },
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: ({ column }: { column: Column<Member, unknown> }) => (
      <DataTableColumnHeader column={column} title='Joined' />
    ),
    cell: ({ row }) => {
      const createdAt = row.getValue<string>('createdAt');

      return (
        <div className='text-muted-foreground flex items-center text-sm'>
          <Calendar className='mr-1 h-3 w-3 flex-shrink-0' />
          <span>{formatDate(createdAt)}</span>
        </div>
      );
    },
    enableSorting: true,
    enableColumnFilter: true,
    meta: {
      label: 'Joined Date',
      variant: 'dateRange'
    },
    minSize: 120,
    size: 140
  },
  {
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => <CellAction data={row.original} />,
    enableSorting: false,
    enableColumnFilter: false,
    minSize: 80,
    size: 100,
    meta: {
      label: 'Actions'
    },
  }
];
