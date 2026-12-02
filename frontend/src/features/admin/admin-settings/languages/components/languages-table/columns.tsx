/* eslint-disable react-hooks/rules-of-hooks */
'use client';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { Globe, Languages as LanguagesIcon, Text } from 'lucide-react';

import { useState } from 'react';
import { toast } from 'sonner';
import { updateLanguage } from '@/lib/actions/admin/languages';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { CellAction } from './cell-action';

// Define options for filtering
const activeStatusOptions = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' }
];

export const columns: ColumnDef<any>[] = [
  {
    id: 'languageName',
    accessorKey: 'languageName',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Language Name' />
    ),
    cell: ({ row }) => (
      <div className='font-medium'>{row.getValue<string>('languageName')}</div>
    ),
    enableColumnFilter: false,
    enableSorting: true,
    meta: {
      label: 'Language Name'
    },
  },
  {
    id: 'country',
    accessorKey: 'country',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Country' />
    ),
    cell: ({ row }) => {
      const country = row.getValue<string>('country');
      return country ? (
        <div className='flex items-center gap-1'>
          <Globe className='h-3 w-3 text-muted-foreground' />
          {country}
        </div>
      ) : (
        <span className='text-muted-foreground'>—</span>
      );
    },

    enableSorting: true,
    meta: {
      label: 'Country'
    },
  },
  {
    id: 'priority',
    accessorKey: 'priority',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Priority' />
    ),
    cell: ({ row }) => {
      const priority = row.getValue<number>('priority');
      return (
        <Badge variant='outline'>
          {priority || 1}
        </Badge>
      );
    },

    enableSorting: true,
    meta: {
      label: 'Priority'
    },
  },
  {
    id: 'isActive',
    accessorKey: 'isActive',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ row }) => {
      const [isLoading, setIsLoading] = useState(false);
      const [isActive, setIsActive] = useState(
        row.getValue<boolean>('isActive')
      );

      const handleStatusChange = async (checked: boolean) => {
        try {
          setIsLoading(true);

          const id = row.original.id;
          if (!id) {
            throw new Error('Language ID not found');
          }

          const updateData = {
            ...row.original,
            isActive: checked
          };

          await updateLanguage(Number(id), updateData);
          setIsActive(checked);
          toast.success(
            `Language ${checked ? 'activated' : 'deactivated'} successfully`
          );
        } catch (error) {
          toast.error('Failed to update language status');
          // Revert the switch state on error
          setIsActive(!checked);
        } finally {
          setIsLoading(false);
        }
      };

      return (
        <Switch
          checked={isActive}
          onCheckedChange={handleStatusChange}
          disabled={isLoading}
          aria-label='Toggle status'
        />
      );
    },
    enableColumnFilter: true,
    enableSorting: true,
    meta: {
      label: 'Status',
      variant: 'multiSelect',
      options: activeStatusOptions
    }
  },
  {
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />,
    meta: {
      label: 'Actions'
    },
  }
];