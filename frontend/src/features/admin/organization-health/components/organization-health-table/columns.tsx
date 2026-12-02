'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { OrganizationHealthCellAction } from './cell-action';

export interface OrganizationHealthRow {
  id: number;
  name: string;
  email: string | null;
  domain: string;
  isActive: boolean;
  isVerified: boolean;
  memberCount: number;
  remainingCredits: number;
  consumedCredits: number;
  recentFailureCount: number;
  lastActivity: string | null;
  createdAt: string;
}

function statusBadge(org: OrganizationHealthRow) {
  if (!org.isActive) return <Badge variant='destructive'>Inactive</Badge>;
  if (org.recentFailureCount > 0) return <Badge variant='warning'>Has Failures</Badge>;
  if (org.remainingCredits <= 0) return <Badge variant='warning'>No Credits</Badge>;
  return <Badge variant='success'>Healthy</Badge>;
}

export const createOrganizationHealthColumns = (): ColumnDef<OrganizationHealthRow>[] => [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<OrganizationHealthRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Organization' />
    ),
    cell: ({ row }) => (
      <div>
        <div className='font-medium'>{row.original.name}</div>
        <div className='text-muted-foreground text-xs'>{row.original.email || 'No email'}</div>
      </div>
    )
  },
  {
    id: 'status',
    accessorKey: 'isActive',
    header: ({ column }: { column: Column<OrganizationHealthRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ row }) => statusBadge(row.original),
    enableSorting: false
  },
  {
    id: 'memberCount',
    accessorKey: 'memberCount',
    header: ({ column }: { column: Column<OrganizationHealthRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Members' />
    ),
    cell: ({ row }) => <div>{row.getValue<number>('memberCount')}</div>
  },
  {
    id: 'remainingCredits',
    accessorKey: 'remainingCredits',
    header: ({ column }: { column: Column<OrganizationHealthRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Remaining Credits' />
    ),
    cell: ({ row }) => <div>{row.getValue<number>('remainingCredits')}</div>
  },
  {
    id: 'recentFailureCount',
    accessorKey: 'recentFailureCount',
    header: ({ column }: { column: Column<OrganizationHealthRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Recent Failures' />
    ),
    cell: ({ row }) => {
      const count = row.getValue<number>('recentFailureCount');
      return count > 0 ? <Badge variant='destructive'>{count}</Badge> : <span>0</span>;
    }
  },
  {
    id: 'lastActivity',
    accessorKey: 'lastActivity',
    header: ({ column }: { column: Column<OrganizationHealthRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Last Activity' />
    ),
    cell: ({ row }) => {
      const lastActivity = row.getValue<string | null>('lastActivity');
      if (!lastActivity) return <span className='text-muted-foreground'>Never</span>;
      return (
        <span className='text-muted-foreground whitespace-nowrap'>
          {formatDistanceToNow(new Date(lastActivity), { addSuffix: true })}
        </span>
      );
    }
  },
  {
    id: 'actions',
    cell: ({ row }) => <OrganizationHealthCellAction data={row.original} />
  }
];

export const organizationHealthColumns = createOrganizationHealthColumns();
