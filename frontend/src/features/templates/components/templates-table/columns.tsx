'use client';

import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { FileText, Text, User } from 'lucide-react';
import { CellAction } from './cell-action';
import { TemplateViewDialog } from '../template-view-dialog';

export interface Template {
  id: number;
  name: string;
  template: string;
  other: string;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

export const columns: ColumnDef<Template>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<Template, unknown> }) => (
      <DataTableColumnHeader column={column} title='Template Name' />
    ),
    cell: ({ row }) => (
      <div className='flex items-center'>
        <FileText className='text-muted-foreground mr-2 h-4 w-4' />
        <TemplateViewDialog template={row.original}>
          <button className='text-left font-medium hover:underline'>
            {row.getValue<string>('name')?.substring(0, 50) ||
              'Untitled Template'}
            {(row.getValue<string>('name')?.length || 0) > 50 ? '...' : ''}
          </button>
        </TemplateViewDialog>
      </div>
    ),

    enableColumnFilter: false,
    meta: {
      label: 'Name'
    },
  },
  {
    id: 'other',
    accessorKey: 'other',
    header: ({ column }: { column: Column<Template, unknown> }) => (
      <DataTableColumnHeader column={column} title='Description' />
    ),
    cell: ({ row }) => (
      <div className='max-w-[200px] truncate'>
        {row.getValue<string>('other') || 'No description'}
      </div>
    ),
    enableColumnFilter: false,
    meta: {
      label: 'Other'
    },
  },
  {
    id: 'createdBy',
    accessorKey: 'createdBy',
    header: ({ column }: { column: Column<Template, unknown> }) => (
      <DataTableColumnHeader column={column} title='Created By' />
    ),
    cell: ({ row }) => (
      <div className='flex items-center'>
        <User className='text-muted-foreground mr-2 h-4 w-4' />
        <span>User {row.getValue<number>('createdBy')}</span>
      </div>
    ),
    enableColumnFilter: false,
    meta: {
      label: 'Created By'
    },
  },
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: ({ column }: { column: Column<Template, unknown> }) => (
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
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />,
    meta: {
      label: 'Actions'
    },
  }
];
