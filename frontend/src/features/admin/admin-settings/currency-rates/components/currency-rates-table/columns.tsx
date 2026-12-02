'use client';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { Text, DollarSign } from 'lucide-react';
import { CellAction } from './cell-action';
import { useState } from 'react';
import { toast } from 'sonner';
import { updateCurrencyRate } from '@/lib/actions/admin/admin';
import { Switch } from '@/components/ui/switch';

// Define active status options for filtering
const activeStatusOptions = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' }
];

export const columns: ColumnDef<any>[] = [
  {
    id: 'currency',
    accessorKey: 'currency',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Currency' />
    ),
    cell: ({ row }) => (
      <div className='flex items-center font-medium'>
        {row.getValue<string>('currency')}
      </div>
    ),
    meta: {
      label: 'Currency',
      placeholder: 'Search by currency...',
      variant: 'text',
      icon: Text
    },
    enableColumnFilter: true,
    enableSorting: true
  },
  // {
  //   id: 'credits',
  //   accessorKey: 'credits',
  //   header: ({ column }: { column: Column<any, unknown> }) => (
  //     <DataTableColumnHeader column={column} title='Credits' />
  //   ),
  //   cell: ({ row }) => (
  //     <div className='font-medium'>{row.getValue<number>('credits')}</div>
  //   ),
  //   enableSorting: true,
  // },
  {
    id: 'isActive',
    accessorKey: 'isActive',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ row }) => <CurrencyStatusCell row={row} />,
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

const CurrencyStatusCell = ({ row }: { row: any }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isActive, setIsActive] = useState(row.getValue('isActive') as boolean);

  const handleStatusChange = async (checked: boolean) => {
    try {
      setIsLoading(true);
      const currencyId = row.original.currencyId || row.original.id;

      await updateCurrencyRate(Number(currencyId), {
        currency: row.original.currency,
        isActive: checked
      });

      setIsActive(checked);
      toast.success(
        `Currency rate ${checked ? 'activated' : 'deactivated'} successfully`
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
