'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Shield, Users } from 'lucide-react';
import { CellAction } from './cell-action';
import type { Role } from '@/lib/actions/rbac';

export const columns: ColumnDef<Role>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<Role, unknown> }) => (
      <DataTableColumnHeader column={column} title='Role Name' />
    ),
    cell: ({ row }) => {
      const role = row.original;
      return (
        <div className='flex items-center gap-2'>
          <span className='font-medium'>{role.name}</span>
        </div>
      );
    },
    enableColumnFilter: false,
    meta: {
      label: 'Name'
    },
  },
  {
    id: 'description',
    accessorKey: 'description',
    header: ({ column }: { column: Column<Role, unknown> }) => (
      <DataTableColumnHeader column={column} title='Description' />
    ),
    cell: ({ row }) => (
      <div className='text-muted-foreground max-w-[220px] truncate'>
        {row.getValue<string>('description') || 'No description'}
      </div>
    ),
    enableColumnFilter: false,
    meta: {
      label: 'Description'
    },
  },
  {
    id: 'permissions',
    accessorKey: 'permissions',
    header: ({ column }: { column: Column<Role, unknown> }) => (
      <DataTableColumnHeader column={column} title='Permissions' />
    ),
    cell: ({ row }) => {
      const permissions = row.original.permissions || [];
      const uniqueServices = Array.from(new Set(permissions.map((p) => p.service)));
      return (
        <div className='flex flex-wrap gap-1'>
          {uniqueServices.slice(0, 3).map((service) => (
            <Badge key={service} variant='outline' className='text-xs'>
              {service}
            </Badge>
          ))}
          {uniqueServices.length > 3 && (
            <Badge variant='outline' className='text-xs'>
              +{uniqueServices.length - 3} more
            </Badge>
          )}
          {uniqueServices.length === 0 && (
            <span className='text-muted-foreground text-xs'>None</span>
          )}
        </div>
      );
    },
    enableColumnFilter: false,
    meta: {
      label: 'Permissions'
    },
  },
  {
    id: 'isActive',
    accessorKey: 'isActive',
    header: ({ column }: { column: Column<Role, unknown> }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ row }) => {
      const active = row.getValue<boolean>('isActive');
      return (
        <Badge variant={active ? 'default' : 'secondary'}>
          {active ? 'Active' : 'Inactive'}
        </Badge>
      );
    },
    enableColumnFilter: false,
    meta: {
      label: 'Is Active'
    },
  },
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: ({ column }: { column: Column<Role, unknown> }) => (
      <DataTableColumnHeader column={column} title='Created' />
    ),
    cell: ({ row }) => {
      const createdAt = row.getValue<string>('createdAt');
      if (!createdAt) return <div>N/A</div>;
      return (
        <div className='text-muted-foreground'>
          {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
        </div>
      );
    },
    enableColumnFilter: false,
    meta: {
      label: 'Created At'
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />,
    meta: {
      label: 'Actions'
    },
  }
];
