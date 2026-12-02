'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';

export interface CreditTransaction {
  id: number;
  organizationId: number;
  serviceType: string;
  creditType: string;
  amount: string;
  transactionType: string;
  description: string;
  subscriptionId?: string;
  metadata?: any;
  createdAt: string;
  organization: {
    name: string;
    orgId: string;
  };
}

// Helper function to get service type badge variant
const getServiceTypeBadgeVariant = (serviceType: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (serviceType) {
    case 'ASSESSMENT':
      return 'default';
    case 'INTERVIEW':
      return 'secondary';
    case 'SCREENING':
    case 'SOURCING':
      return 'outline';
    default:
      return 'secondary';
  }
};

// Helper function to get transaction type badge variant
const getTransactionTypeBadgeVariant = (transactionType: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (transactionType) {
    case 'ADDED':
      return 'default';
    case 'CONSUMPTION':
    case 'DEBIT':
      return 'destructive';
    case 'RESET':
      return 'outline';
    case 'CREDIT':
      return 'secondary';
    default:
      return 'secondary';
  }
};

// Helper function to format service type display
const formatServiceType = (serviceType: string) => {
  return serviceType.charAt(0) + serviceType.slice(1).toLowerCase();
};

// Helper function to format transaction type display
const formatTransactionType = (transactionType: string) => {
  return transactionType.charAt(0) + transactionType.slice(1).toLowerCase();
};

export const creditTransactionColumns: ColumnDef<CreditTransaction>[] = [
  {
    accessorKey: 'serviceType',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Service Type" />
    ),
    cell: ({ row }) => {
      const serviceType = row.getValue('serviceType') as string;
      return (
        <Badge variant={getServiceTypeBadgeVariant(serviceType)}>
          {formatServiceType(serviceType)}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
    enableSorting: false,
  },
  {
    accessorKey: 'amount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue('amount') as string);
      const transactionType = row.getValue('transactionType') as string;
      
      // Determine prefix and color based on transaction type
      let prefix = '';
      let colorClass = '';
      
      if (transactionType === 'ADDED' || transactionType === 'CREDIT') {
        // Credits added - show green with +
        prefix = '+';
        colorClass = 'text-green-600 dark:text-green-400';
      } else if (transactionType === 'CONSUMPTION' || transactionType === 'DEBIT') {
        // Credits consumed - show red with -
        prefix = '-';
        colorClass = 'text-red-600 dark:text-red-400';
      } else if (transactionType === 'RESET') {
        // Reset - show neutral, no prefix
        prefix = '';
        colorClass = 'text-gray-600 dark:text-gray-400';
      } else {
        // Default case
        prefix = '';
        colorClass = 'text-gray-600 dark:text-gray-400';
      }
      
      return (
        <div className="flex items-center space-x-2">
          <span className={`font-mono ${colorClass}`}>
            {prefix}{amount}
          </span>
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: 'transactionType',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Transaction Type" />
    ),
    cell: ({ row }) => {
      const transactionType = row.getValue('transactionType') as string;
      return (
        <Badge variant={getTransactionTypeBadgeVariant(transactionType)}>
          {formatTransactionType(transactionType)}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
    enableSorting: false,
  },
  {
    accessorKey: 'description',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Description" />
    ),
    cell: ({ row }) => {
      const description = row.getValue('description') as string;
      return (
        <div className="max-w-[300px] truncate" title={description}>
          {description}
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Date" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue('createdAt') as string);
      return (
        <div className="flex flex-col">
          <span className="font-medium">
            {format(date, 'MMM dd, yyyy')}
          </span>
          <span className="text-xs text-muted-foreground">
            {format(date, 'h:mm a')}
          </span>
        </div>
      );
    },
    enableSorting: false,
  }
];

// Filter options for the data table toolbar
export const SERVICE_TYPE_OPTIONS = [
  { id: 'ASSESSMENT', name: 'Assessment' },
  { id: 'INTERVIEW', name: 'Interview' },
  { id: 'SCREENING', name: 'Screening' },
  { id: 'SOURCING', name: 'Sourcing' }
];

export const TRANSACTION_TYPE_OPTIONS = [
  { id: 'ADDED', name: 'Added' },
  { id: 'CONSUMPTION', name: 'Consumption' },
  { id: 'DEBIT', name: 'Debit' },
  { id: 'RESET', name: 'Reset' },
  { id: 'CREDIT', name: 'Credit' }
];

export const CREDIT_TYPE_OPTIONS = [
  { id: 'SUBSCRIPTION', name: 'Subscription' },
  { id: 'PURCHASE', name: 'Purchase' },
  { id: 'BONUS', name: 'Bonus' }
];
