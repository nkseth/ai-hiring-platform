'use client';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { Text } from 'lucide-react';
import { CellAction } from './cell-action';
import { useState } from 'react';
import { toast } from 'sonner';
import { updateOrganizationType } from '@/lib/actions/admin/admin';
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
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ row }) => <OrganizationStatusCell row={row} />,
    enableColumnFilter: true,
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

const OrganizationStatusCell = ({ row }: { row: any }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isActive, setIsActive] = useState(row.getValue('isActive') as boolean);

  const handleStatusChange = async (checked: boolean) => {
    try {
      setIsLoading(true);
      const id = row.original.id;

      if (!id) throw new Error('Organization Type ID not found');

      await updateOrganizationType(Number(id), {
        name: row.original.name,
        isActive: checked
      });

      setIsActive(checked);
      toast.success(
        `Organization Type ${checked ? 'activated' : 'deactivated'} successfully`
      );
    } catch (error) {
      console.error('Update error:', error);
      toast.error('Failed to update status');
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
};
