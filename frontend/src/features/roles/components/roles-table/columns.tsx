'use client';

import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Shield, Users } from 'lucide-react';
import { CellAction } from './cell-action';
import type { Role } from '@/lib/actions/rbac';
import { Badge } from '@/components/ui/badge';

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
          {role.isGlobal && (
            <Badge variant='secondary' className='text-xs'>
              Global
            </Badge>
          )}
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
    cell: ({ row }) => {
      const description = row.getValue<string>('description');
      return (
        <div className='text-muted-foreground max-w-[250px] truncate'>
          {description || 'No description'}
        </div>
      );
    },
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
      const services = permissions.map((p) => p.service);
      const uniqueServices = Array.from(new Set(services));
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
        </div>
      );
    },
    enableColumnFilter: false,
    meta: {
      label: 'Permissions'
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

      const date = new Date(createdAt);
      return (
        <div className='text-muted-foreground'>
          {formatDistanceToNow(date, { addSuffix: true })}
        </div>
      );
    },
    enableColumnFilter: false,
    meta: {
      label: 'Created At'
    },
  },
  {
    id: 'updatedAt',
    accessorKey: 'updatedAt',
    header: ({ column }: { column: Column<Role, unknown> }) => (
      <DataTableColumnHeader column={column} title='Updated' />
    ),
    cell: ({ row }) => {
      const updatedAt = row.getValue<string>('updatedAt');
      if (!updatedAt) return <div>N/A</div>;

      const date = new Date(updatedAt);
      return (
        <div className='text-muted-foreground'>
          {formatDistanceToNow(date, { addSuffix: true })}
        </div>
      );
    },
    enableColumnFilter: false,
    meta: {
      label: 'Updated At'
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
