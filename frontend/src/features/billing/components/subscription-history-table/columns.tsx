'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';

export interface SubscriptionHistory {
  id: number;
  billingPlanId: string;
  gatewayType: string;
  gatewaySubscriptionId: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  organization: {
    id: number;
    name: string;
    email: string | null;
  };
}

// Helper function to get status badge variant
const getStatusBadgeVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case 'ACTIVE':
      return 'default';
    case 'CANCELLED':
    case 'CANCELED':
      return 'destructive';
    case 'PAUSED':
    case 'SUSPENDED':
      return 'outline';
    case 'PENDING':
      return 'secondary';
    default:
      return 'secondary';
  }
};

// Helper function to get gateway type badge variant
const getGatewayTypeBadgeVariant = (gatewayType: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (gatewayType) {
    case 'STRIPE':
      return 'default';
    case 'PAYPAL':
      return 'secondary';
    case 'MANUAL':
      return 'outline';
    default:
      return 'secondary';
  }
};

// Helper function to format status display
const formatStatus = (status: string) => {
  return status.charAt(0) + status.slice(1).toLowerCase();
};

// Helper function to format gateway type display
const formatGatewayType = (gatewayType: string) => {
  return gatewayType.charAt(0) + gatewayType.slice(1).toLowerCase();
};

export const subscriptionHistoryColumns: ColumnDef<SubscriptionHistory>[] = [
  {
    accessorKey: 'billingPlanId',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Plan ID" />
    ),
    cell: ({ row }) => {
      const planId = row.getValue('billingPlanId') as string;
      return (
        <div className="font-mono text-sm max-w-[150px] truncate" title={planId}>
          {planId}
        </div>
      );
    }
    ,
    enableSorting: false,
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.getValue('status') as string;
      const cancelAtPeriodEnd = row.original.cancelAtPeriodEnd;
      
      return (
        <div className="flex flex-col space-y-1">
          <Badge variant={getStatusBadgeVariant(status)}>
            {formatStatus(status)}
          </Badge>
          {cancelAtPeriodEnd && (
            <Badge variant="outline" className="text-xs">
              Cancels at period end
            </Badge>
          )}
        </div>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    }
    ,
    enableSorting: false,
  },
  {
    accessorKey: 'gatewayType',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Gateway" />
    ),
    cell: ({ row }) => {
      const gatewayType = row.getValue('gatewayType') as string;
      return (
        <Badge variant={getGatewayTypeBadgeVariant(gatewayType)}>
          {formatGatewayType(gatewayType)}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    }
    ,
    enableSorting: false,
  },
  {
    accessorKey: 'currentPeriodStart',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Period Start" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue('currentPeriodStart') as string);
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
    }
    ,
    enableSorting: false,
  },
  {
    accessorKey: 'currentPeriodEnd',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Period End" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue('currentPeriodEnd') as string);
      const now = new Date();
      const isExpired = date < now;
      
      return (
        <div className="flex flex-col">
          <span className={`font-medium ${isExpired ? 'text-red-600 dark:text-red-400' : ''}`}>
            {format(date, 'MMM dd, yyyy')}
          </span>
          <span className="text-xs text-muted-foreground">
            {format(date, 'h:mm a')}
          </span>
          {isExpired && (
            <span className="text-xs text-red-600 dark:text-red-400">Expired</span>
          )}
        </div>
      );
    }
    ,
    enableSorting: false,
  },
  {
    accessorKey: 'gatewaySubscriptionId',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Gateway Sub ID" />
    ),
    cell: ({ row }) => {
      const gatewaySubId = row.getValue('gatewaySubscriptionId') as string;
      return (
        <div className="font-mono text-sm max-w-[150px] truncate" title={gatewaySubId}>
          {gatewaySubId}
        </div>
      );
    }
    ,
    enableSorting: false,
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created" />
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
    }
    ,
    enableSorting: false,
  }
];

// Filter options for the data table toolbar
export const SUBSCRIPTION_STATUS_OPTIONS = [
  { id: 'ACTIVE', name: 'Active' },
  { id: 'CANCELLED', name: 'Cancelled' },
  { id: 'CANCELED', name: 'Canceled' },
  { id: 'PAUSED', name: 'Paused' },
  { id: 'SUSPENDED', name: 'Suspended' },
  { id: 'PENDING', name: 'Pending' }
];

export const GATEWAY_TYPE_OPTIONS = [
  { id: 'STRIPE', name: 'Stripe' },
  { id: 'PAYPAL', name: 'PayPal' },
  { id: 'MANUAL', name: 'Manual' }
];

