'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Calendar, FileText, Text, CheckCircle, XCircle } from 'lucide-react';
import { CellAction } from './cell-action';
import { HiringFlowStepper } from '@/components/ui/hiring-flow/hiring-flow-stepper';
import type { HiringFlow } from '@/types/hiring-flow';

export const columns: ColumnDef<HiringFlow>[] = [
  {
    id: 'id',
    accessorKey: 'id',
    header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
      <DataTableColumnHeader column={column} title='ID' />
    ),
    cell: ({ row }) => (
      <div className='flex items-center'>
        <div className='font-medium'>{row.getValue<number>('id')}</div>
      </div>
    ),
    enableColumnFilter: true,
    enableSorting: true,
    meta: {
      label: 'ID'
    }
  },
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Name' />
    ),
    cell: ({ row }) => (
      <div className='font-medium'>{row.getValue<string>('name')}</div>
    ),
    enableSorting: false,
    enableColumnFilter: false,
    meta: {
      label: 'Name'
    },
  },
  // {
  //   id: 'description',
  //   accessorKey: 'description',
  //   header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
  //     <DataTableColumnHeader column={column} title='Description' />
  //   ),
  //   cell: ({ row }) => (
  //     <div className='max-w-[300px]'>
  //       <div className='text-muted-foreground truncate text-sm'>
  //         {row.getValue<string>('description') || 'No description provided'}
  //       </div>
  //     </div>
  //   ),
  //   meta: {
  //     label: 'Description',
  //     variant: 'text',
  //     placeholder: 'Search description...',
  //     icon: Text
  //   },
  //   enableColumnFilter: true,
  //   enableSorting: false
  // },
  {
    id: 'stages',
    accessorKey: 'hiringFlowStages',
    header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Stages' />
    ),
    cell: ({ row }) => (
      <div className='py-2'>
        <HiringFlowStepper
          stages={row.original.hiringFlowStages}
          size='md'
          showLabels={false}
        />
      </div>
    ),
    enableSorting: false,
    meta: {
      label: 'Stages'
    }
  },

  {
    id: 'createdBy',
    accessorKey: 'createdByUser',
    header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Created By' />
    ),
    cell: ({ row }) => {
      const user = row.original.createdByUser;
      if (!user)
        return <div className='text-muted-foreground text-sm'>Unknown</div>;

      return (
        <div className='flex items-center gap-2'>
          <UserAvatarProfile
            user={{
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              avatar: null
            }}
            className='h-8 w-8'
          />
          <div>
            <div className='text-sm font-medium'>
              {user.firstName} {user.lastName}
            </div>
            <div className='text-muted-foreground text-xs'>{user.email}</div>
          </div>
        </div>
      );
    },
    enableSorting: false,
    meta: {
      label: 'Created By User'
    },
  },
  // {
  //   id: 'updatedBy',
  //   accessorKey: 'updatedByUser',
  //   header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
  //     <DataTableColumnHeader column={column} title='Updated By' />
  //   ),
  //   cell: ({ row }) => {
  //     const user = row.original.updatedByUser;
  //     if (!user)
  //       return <div className='text-muted-foreground text-sm'>Unknown</div>;

  //     return (
  //       <div className='flex items-center gap-2'>
  //         <UserAvatarProfile
  //           user={{
  //             firstName: user.firstName,
  //             lastName: user.lastName,
  //             email: user.email,
  //             avatar: undefined
  //           }}
  //           className='h-8 w-8'
  //         />
  //         <div>
  //           <div className='text-sm font-medium'>
  //             {user.firstName} {user.lastName}
  //           </div>
  //           <div className='text-muted-foreground text-xs'>{user.email}</div>
  //         </div>
  //       </div>
  //     );
  //   },
  //   enableSorting: true,
  //   meta: {
  //     label: 'Updated By'
  //   }
  // },
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Created' />
    ),
    cell: ({ row }) => {
      const createdAt = row.getValue<string>('createdAt');
      if (!createdAt) return <div>N/A</div>;

      const date = new Date(createdAt);
      return (
        <div className='text-muted-foreground flex items-center'>
          <Calendar className='mr-2 h-4 w-4' />
          <div className='text-sm'>
            {formatDistanceToNow(date, { addSuffix: true })}
          </div>
        </div>
      );
    },
    enableSorting: true,

    enableColumnFilter: true,
    meta: {
      label: 'Created At'
    },
  },
  {
    id: 'updatedAt',
    accessorKey: 'updatedAt',
    header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Updated' />
    ),
    cell: ({ row }) => {
      const updatedAt = row.getValue<string>('updatedAt');
      if (!updatedAt) return <div>N/A</div>;

      const date = new Date(updatedAt);
      return (
        <div className='text-muted-foreground flex items-center'>
          <Calendar className='mr-2 h-4 w-4' />
          <div className='text-sm'>
            {formatDistanceToNow(date, { addSuffix: true })}
          </div>
        </div>
      );
    },
    enableSorting: true,

    enableColumnFilter: true,
    meta: {
      label: 'Updated At'
    },
  },
  {
    id: 'actions',
     header: ({ column }: { column: Column<HiringFlow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Action' />
    ),
    cell: ({ row }) => <CellAction data={row.original} />,
    meta: {
      label: 'Actions'
    }
  }
];
