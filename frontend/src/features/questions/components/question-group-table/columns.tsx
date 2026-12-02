'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import { FavoriteQuestionList } from '@/types/assessment';
import { CellAction } from './action-cell';
import { FavoriteListCell } from './favorite-list-cell';

export const questionGroupColumns: ColumnDef<FavoriteQuestionList>[] = [
  {
    id: 'question_list_name',
    accessorKey: 'question_list_name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='List Name' />
    ),
    cell: ({ row }) => (
      <span className='font-medium'>{row.getValue('question_list_name')}</span>
    ),
    enableColumnFilter: false,
    enableSorting: false
  },
  {
    id: 'question_list_description',
    accessorKey: 'question_list_description',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Description' />
    ),
    cell: ({ row }) => (
      <span className='text-muted-foreground block max-w-[300px] truncate'>
        {row.getValue('question_list_description') || '-'}
      </span>
    ),
    enableColumnFilter: false,
    enableSorting: false
  },
  {
    id: 'question_count',
    accessorKey: 'question_list',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Questions' />
    ),
    cell: ({ row }) => {
      const questions = row.original.question_list;
      return (
        <Badge variant='outline' className='font-mono'>
          {questions?.length || 0} questions
        </Badge>
      );
    },
    enableColumnFilter: false,
    enableSorting: false
  },
  {
    id: 'manage',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Manage' />
    ),
    cell: ({ row }) => <FavoriteListCell data={row.original} />,
    enableSorting: false,
    enableColumnFilter: false
  },
  {
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />,
    enableSorting: false,
    enableColumnFilter: false
  }
];
