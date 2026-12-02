'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Mail, Calendar, UserCheck, UserX } from 'lucide-react';
import { CellAction } from './cell-action';

import { StatusPopover } from '../status-popover';
import { Invite } from '@/types/invite';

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
function getFullName(firstName?: string, lastName?: string): string {
  const first = firstName?.trim() || '';
  const last = lastName?.trim() || '';
  const fullName = `${first} ${last}`.trim();
  return fullName || 'Unknown User';
}

export const columns: ColumnDef<Invite>[] = [
  {
    id: 'creator',
    accessorKey: 'creator',
    header: ({ column }: { column: Column<Invite, unknown> }) => (
      <DataTableColumnHeader column={column} title='Requester' />
    ),
    cell: ({ row }) => {
      const creator = row.getValue<Invite['creator']>('creator');
      if (!creator) {
        return <div className='text-muted-foreground'>Unknown Requester</div>;
      }

      const fullName = getFullName(creator.firstName, creator.lastName);

      return (
        <div className='flex min-w-0 items-center gap-3'>
          <UserAvatarProfile
            user={{
              firstName: creator.firstName,
              lastName: creator.lastName,
              email: creator.email,
              avatar: creator.avatar
            }}
            className='h-8 w-8 flex-shrink-0'
          />
          <div className='min-w-0 flex-1'>
            <div className='truncate font-medium' title={fullName}>
              {fullName}
            </div>
            <div
              className='text-muted-foreground truncate text-xs'
              title={creator.email}
            >
              {creator.email}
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
      label: 'Creator'
    },
  },
  {
    id: 'user',
    accessorKey: 'user',
    header: ({ column }: { column: Column<Invite, unknown> }) => (
      <DataTableColumnHeader column={column} title='Invitee' />
    ),
    cell: ({ row }) => {
      const user = row.getValue<Invite['user']>('user');
      const email = row.original.email;

      if (!user) {
        // User not registered on platform
        return (
          <div className='flex min-w-0 items-center gap-3'>
            <UserAvatarProfile
              user={{
                firstName: '',
                lastName: '',
                email: email,
                avatar: null
              }}
              className='h-8 w-8 flex-shrink-0'
            />
            <div className='min-w-0 flex-1'>
              <div className='text-muted-foreground truncate text-sm'>
                Not registered
              </div>
              <div
                className='text-muted-foreground truncate text-xs'
                title={email}
              >
                {email}
              </div>
            </div>
          </div>
        );
      }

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
    enableColumnFilter: true,
    enableSorting: false,
    minSize: 200,
    size: 250,
    meta: {
      label: 'User'
    },
  },
  {
    id: 'email',
    accessorKey: 'email',
    header: ({ column }: { column: Column<Invite, unknown> }) => (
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
    enableSorting: false,
    enableColumnFilter: false,
    minSize: 180,
    size: 220,
    meta: {
      label: 'Email'
    },
  },
  {
    id: 'registrationStatus',
    accessorKey: 'user',
    header: ({ column }: { column: Column<Invite, unknown> }) => (
      <DataTableColumnHeader column={column} title='Registration' />
    ),
    cell: ({ row }) => {
      const user = row.getValue<Invite['user']>('user');
      const isRegistered = !!user;

      return (
        <Badge
          variant={isRegistered ? 'outline' : 'secondary'}
          className='flex items-center gap-1'
        >
          {isRegistered ? (
            <>
              <UserCheck className='h-3 w-3 text-green-500' />
              Registered
            </>
          ) : (
            <>
              <UserX className='h-3 w-3 text-orange-500' />
              Not Registered
            </>
          )}
        </Badge>
      );
    },
    enableSorting: false,
    enableColumnFilter: false,

    minSize: 140,
    size: 160,
    meta: {
      label: 'User'
    },
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: ({ column }: { column: Column<Invite, unknown> }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ row }) => {
      const invite = row.original;
      return <StatusPopover invite={invite} />;
    },
    enableSorting: false,
    enableColumnFilter: true,
    meta: {
      label: 'Status',
      variant: 'select',
      options: [
        { label: 'Pending', value: 'PENDING' },
        { label: 'Joined', value: 'JOINED' },
        { label: 'Rejected', value: 'REJECTED' },
        { label: 'Cancelled', value: 'CANCELLED' }
      ]
    },
    minSize: 120,
    size: 140
  },
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: ({ column }: { column: Column<Invite, unknown> }) => (
      <DataTableColumnHeader column={column} title='Requested' />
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
    enableSorting: false,
    enableColumnFilter: true,
    meta: {
      label: 'Requested Date',
      variant: 'dateRange'
    },
    minSize: 140,
    size: 160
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
