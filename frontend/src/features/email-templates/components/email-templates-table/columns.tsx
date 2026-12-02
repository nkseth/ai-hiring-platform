'use client';

import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Tag } from 'lucide-react';
import { CellAction } from './cell-action';
import { TemplateNameCell } from './template-name-cell';
import { EMAIL_TYPE_LABELS, EMAIL_TEMPLATE_CATEGORY_LABELS, ORG_MANAGEABLE_CATEGORIES } from '../../constants';

export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  htmlContent: string;
  textContent: string | null;
  allowedVars: string[] | null;
  category: string | null;
  emailType: string | null;
  isDefault?: boolean;
  isGlobal?: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

export const columns: ColumnDef<EmailTemplate>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<EmailTemplate, unknown> }) => (
      <DataTableColumnHeader column={column} title='Template Name' />
    ),
    cell: ({ row }) => <TemplateNameCell template={row.original} />,
    enableColumnFilter: false,
    meta: {
      label: 'Name'
    },
  },
  {
    id: 'subject',
    accessorKey: 'subject',
    header: ({ column }: { column: Column<EmailTemplate, unknown> }) => (
      <DataTableColumnHeader column={column} title='Subject' />
    ),
    cell: ({ row }) => (
      <div className='max-w-[250px] truncate'>
        {row.getValue<string>('subject') || 'No subject'}
      </div>
    ),
    enableColumnFilter: false,
    meta: {
      label: 'Subject'
    },
  },
  {
    id: 'category',
    accessorKey: 'category',
    header: ({ column }: { column: Column<EmailTemplate, unknown> }) => (
      <DataTableColumnHeader column={column} title='Category' />
    ),
    meta: {
      label: 'Category',
      variant: 'select',
      options: ORG_MANAGEABLE_CATEGORIES.map((k) => ({ label: EMAIL_TEMPLATE_CATEGORY_LABELS[k] || k, value: k }))
    },
    enableColumnFilter: true,
    cell: ({ row }) => {
      const category = row.getValue<string>('category');
      const emailType = row.original.emailType;
      return (
        <div className='flex items-center'>
          {category ? (
            <Tag className='text-muted-foreground mr-2 h-4 w-4' />
          ) : null}
          <div>
            <span>{category ? EMAIL_TEMPLATE_CATEGORY_LABELS[category as keyof typeof EMAIL_TEMPLATE_CATEGORY_LABELS] || category : 'Uncategorized'}</span>
            {emailType && (
              <p className='text-muted-foreground text-xs'>
                {EMAIL_TYPE_LABELS[emailType] || emailType}
              </p>
            )}
          </div>
        </div>
      );
    }
  },
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: ({ column }: { column: Column<EmailTemplate, unknown> }) => (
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
    header: ({ column }: { column: Column<EmailTemplate, unknown> }) => (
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
