/* eslint-disable react-hooks/rules-of-hooks */
'use client';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { Text } from 'lucide-react';
import { CellAction } from './cell-action';
import { useState } from 'react';
import { toast } from 'sonner';
import { updateMaxEducation } from '@/lib/actions/admin/admin';
import { Switch } from '@/components/ui/switch';

// Define active status options for filtering
const activeStatusOptions = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' }
];

export const columns: ColumnDef<any>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Name' />
    ),
    cell: ({ row }) => (
      <div className='font-medium'>{row.getValue<string>('name')}</div>
    ),
    meta: {
      label: 'Name',
      placeholder: 'Search by name...',
      variant: 'text',
      icon: Text
    },
    enableColumnFilter: true,
    enableSorting: true
  },
  {
    id: 'isActive',
    accessorKey: 'isActive',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ row }) => {
      // eslint-disable-next-line react-hooks/rules-of-hooks
      const [isLoading, setIsLoading] = useState(false);
      const [isActive, setIsActive] = useState(
        row.getValue<boolean>('isActive')
      );

      const handleStatusChange = async (checked: boolean) => {
        try {
          setIsLoading(true);

          const id = row.original.id;
          if (!id) {
            throw new Error('Education ID not found');
          }

          const updateData = {
            name: row.original.name,
            isActive: checked
          };

          await updateMaxEducation(Number(id), updateData);
          setIsActive(checked);
          toast.success(
            `Education level ${checked ? 'activated' : 'deactivated'} successfully`
          );
        } catch (error) {
          console.error('Error updating education status:', error);
          toast.error('Failed to update education status');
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
