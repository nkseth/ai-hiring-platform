'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow, format } from 'date-fns';
import { Check, X, Text, Calendar, DollarSign, Ticket } from 'lucide-react';
import { CellAction } from './cell-action';
import { Switch } from '@/components/ui/switch';
import { updateCouponStatus } from '@/lib/actions/admin/coupon';
import { useState } from 'react';
import { toast } from 'sonner';

// Define active status options for filtering
const activeStatusOptions = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' }
];

export const columns: ColumnDef<any>[] = [
  {
    id: 'uniqueId',
    accessorKey: 'uniqueId',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Coupon Code' />
    ),
    cell: ({ row }) => (
      <div className='flex items-center'>
        <Ticket className='text-muted-foreground mr-2 h-4 w-4' />
        <div className='font-medium uppercase'>
          {row.getValue<string>('uniqueId')}
        </div>
      </div>
    ),
    meta: {
      label: 'Coupon Code',
      placeholder: 'Search by code...',
      variant: 'text',
      icon: Text
    },
    enableColumnFilter: true
  },
  {
    id: 'amount',
    accessorKey: 'amount',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Amount' />
    ),
    cell: ({ row }) => (
      <div className='flex items-center'>
        <DollarSign className='text-muted-foreground mr-2 h-4 w-4' />
        <div className='font-medium'>{row.getValue<number>('amount')}</div>
      </div>
    ),
    meta: {
      label: 'Amount'
    },
  },
  {
    id: 'expiryDate',
    accessorKey: 'expiryDate',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Expiry Date' />
    ),
    cell: ({ row }) => {
      const expiryDate = row.getValue<string>('expiryDate');
      if (!expiryDate) return <div>N/A</div>;

      const date = new Date(expiryDate);
      return (
        <div className='flex items-center'>
          <Calendar className='text-muted-foreground mr-2 h-4 w-4' />
          <div>{format(date, 'MMM dd, yyyy')}</div>
        </div>
      );
    },
    meta: {
      label: 'Expiry Date'
    },
  },
  {
    id: 'oneTime',
    accessorKey: 'oneTime',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='One Time' />
    ),
    cell: ({ row }) => {
      const oneTime = row.getValue<boolean>('oneTime');
      const Icon = oneTime ? Check : X;

      return (
        <Badge
          variant={oneTime ? 'default' : 'secondary'}
          className='capitalize'
        >
          <Icon className='mr-1 h-3 w-3' />
          {oneTime ? 'Yes' : 'No'}
        </Badge>
      );
    },
    meta: {
      label: 'One Time'
    },
  },
  {
    id: 'forSpecificOrganizations',
    accessorKey: 'forSpecificOrganizations',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Specific Orgs' />
    ),
    cell: ({ row }) => {
      const forSpecificOrgs = row.getValue<boolean>('forSpecificOrganizations');
      const Icon = forSpecificOrgs ? Check : X;

      return (
        <Badge
          variant={forSpecificOrgs ? 'default' : 'secondary'}
          className='capitalize'
        >
          <Icon className='mr-1 h-3 w-3' />
          {forSpecificOrgs ? 'Yes' : 'No'}
        </Badge>
      );
    },
    meta: {
      label: 'For Specific Organizations'
    },
  },
  {
    id: 'isActive',
    accessorKey: 'isActive',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ row }) => <StatusCell row={row} />,
    enableColumnFilter: true,
    meta: {
      label: 'Status',
      variant: 'multiSelect',
      options: activeStatusOptions
    }
  },
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: ({ column }: { column: Column<any, unknown> }) => (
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

const StatusCell = ({ row }: { row: any }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isActive, setIsActive] = useState(row.getValue('isActive') as boolean);

  const handleStatusChange = async (checked: boolean) => {
    try {
      setIsLoading(true);
      await updateCouponStatus(row.original.id, checked);
      setIsActive(checked);
      toast.success(
        `Coupon ${checked ? 'activated' : 'deactivated'} successfully`
      );
    } catch (error) {
      toast.error('Failed to update coupon status');
      setIsActive(!checked);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='flex items-center'>
      <Switch
        checked={isActive}
        onCheckedChange={handleStatusChange}
        disabled={isLoading}
        aria-label='Toggle status'
      />
    </div>
  );
};
