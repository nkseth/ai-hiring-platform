'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import {
  Calendar,
  CreditCard,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Package
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';

// Define the RazorpayPlan type based on your data structure
export interface RazorpayPlan {
  gateway: string;
  id: string;
  name: string;
  description: string;
  metadata: {
    billingCycle: string;
    category: string;
    currency: string;
    lastSyncedAt: string;
    planId: string;
    planType: string;
    price: string;
    priority: string;
    pushedToGateways: string;
    syncErrors?: string;
    updated_reason: string;
  };
  prices: Array<{
    id: string;
    amount: number;
    currency: string;
    interval: string;
    interval_count: number;
    metadata: {
      billingCycle: string;
      planId: string;
      planType: string;
    };
  }>;
}

// Helper function to create filter options
export function createFilterOptions<T>(
  data: T[],
  accessor: keyof T | ((item: T) => any),
  labelFormatter?: (value: any) => string
) {
  const values = data
    .map((item) => {
      const value =
        typeof accessor === 'function' ? accessor(item) : item[accessor];
      return value;
    })
    .filter(Boolean);

  const uniqueValues = Array.from(new Set(values));

  return uniqueValues.map((value) => ({
    label: labelFormatter ? labelFormatter(value) : String(value),
    value: String(value),
    count: values.filter((v) => v === value).length
  }));
}

// Helper function to format currency
function formatCurrency(amount: number, currency: string): string {
  const value = amount / 100; // Convert from cents
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase()
  }).format(value);
}

// Helper function to safely format date
function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return 'Invalid date';
  }
}

// Helper function to get priority badge variant
function getPriorityVariant(priority: string) {
  switch (priority.toLowerCase()) {
    case 'high':
      return 'destructive';
    case 'medium':
      return 'default';
    case 'low':
      return 'secondary';
    default:
      return 'outline';
  }
}

// Helper function to get plan type badge variant
function getPlanTypeVariant(planType: string) {
  switch (planType.toLowerCase()) {
    case 'base':
      return 'default';
    case 'premium':
      return 'secondary';
    case 'enterprise':
      return 'outline';
    default:
      return 'secondary';
  }
}

// Helper function to parse sync errors
function parseSyncErrors(syncErrors?: string): string[] {
  if (!syncErrors) return [];
  try {
    return JSON.parse(syncErrors);
  } catch {
    return [syncErrors];
  }
}

export const createRazorpayPlansColumns = (
  data: RazorpayPlan[] = []
): ColumnDef<RazorpayPlan>[] => {
  // Create filter options
  const categoryOptions = createFilterOptions(
    data,
    (item) => item.metadata?.category,
    (category) => category?.charAt(0).toUpperCase() + category?.slice(1)
  );

  const billingCycleOptions = createFilterOptions(
    data,
    (item) => item.metadata?.billingCycle,
    (cycle) => cycle?.toLowerCase().replace('_', ' ')
  );

  const priorityOptions = createFilterOptions(
    data,
    (item) => item.metadata?.priority,
    (priority) => priority?.charAt(0).toUpperCase() + priority?.slice(1)
  );

  const planTypeOptions = createFilterOptions(
    data,
    (item) => item.metadata?.planType,
    (type) => type?.charAt(0).toUpperCase() + type?.slice(1)
  );

  return [
    {
      id: 'plan',
      accessorKey: 'name',
      header: ({ column }: { column: Column<RazorpayPlan, unknown> }) => (
        <DataTableColumnHeader column={column} title='Plan Details' />
      ),
      cell: ({ row }) => {
        const plan = row.original;
        const hasErrors =
          plan.metadata.syncErrors &&
          parseSyncErrors(plan.metadata.syncErrors).length > 0;

        return (
          <div className='flex items-start gap-3'>
            <div className='bg-primary/10 flex h-10 w-10 items-center justify-center rounded-lg'>
              <Package className='text-primary h-5 w-5' />
            </div>
            <div className='flex min-w-0 flex-1 flex-col'>
              <div className='flex items-center gap-2'>
                <span className='font-medium'>{plan.name}</span>
                {/* {hasErrors && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <AlertTriangle className='h-4 w-4 text-amber-500' />
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className='max-w-xs'>
                          <p className='font-medium'>Sync Errors:</p>
                          {parseSyncErrors(plan.metadata.syncErrors).map(
                            (error, index) => (
                              <p key={index} className='text-sm'>
                                {error}
                              </p>
                            )
                          )}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )} */}
              </div>
              <p className='text-muted-foreground text-sm'>
                {plan.description}
              </p>
              <div className='text-muted-foreground mt-1 flex items-center gap-1 text-xs'>
                <span>ID: {plan.id}</span>
              </div>
            </div>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: false
    },
    {
      id: 'pricing',
      accessorKey: 'prices',
      header: ({ column }: { column: Column<RazorpayPlan, unknown> }) => (
        <DataTableColumnHeader column={column} title='Pricing' />
      ),
      cell: ({ row }) => {
        const prices = row.original.prices;
        const mainPrice = prices[0]; // Get the first price

        if (!mainPrice) {
          return <span className='text-muted-foreground'>No pricing</span>;
        }

        return (
          <div className='flex items-center gap-2'>
            <div className='flex flex-col'>
              <span className='font-medium'>
                {formatCurrency(mainPrice.amount, mainPrice.currency)}
              </span>
              <span className='text-muted-foreground text-xs'>
                per {mainPrice.interval}
                {mainPrice.interval_count > 1 &&
                  ` (${mainPrice.interval_count})`}
              </span>
            </div>
          </div>
        );
      },
      enableSorting: false,
      enableColumnFilter: false
    },
    {
      id: 'category',
      accessorFn: (row) => row.metadata?.category || '',
      header: ({ column }: { column: Column<RazorpayPlan, unknown> }) => (
        <DataTableColumnHeader column={column} title='Category' />
      ),
      cell: ({ row }) => {
        const category = row.getValue<string>('category');
        if (!category) return <div className='text-muted-foreground'>N/A</div>;

        return (
          <Badge variant='outline' className='capitalize'>
            {category}
          </Badge>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Category',
        variant: 'select',
        options: categoryOptions
      }
    },
    {
      id: 'billingCycle',
      accessorFn: (row) => row.metadata?.billingCycle || '',
      header: ({ column }: { column: Column<RazorpayPlan, unknown> }) => (
        <DataTableColumnHeader column={column} title='Billing Cycle' />
      ),
      cell: ({ row }) => {
        const billingCycle = row.getValue<string>('billingCycle');
        if (!billingCycle)
          return <span className='text-muted-foreground'>-</span>;

        return (
          <Badge variant='secondary' className='capitalize'>
            <Clock className='mr-1 h-3 w-3' />
            {billingCycle.toLowerCase()}
          </Badge>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Billing Cycle',
        variant: 'select',
        options: billingCycleOptions
      }
    },
    {
      id: 'planType',
      accessorFn: (row) => row.metadata?.planType || '',
      header: ({ column }: { column: Column<RazorpayPlan, unknown> }) => (
        <DataTableColumnHeader column={column} title='Plan Type' />
      ),
      cell: ({ row }) => {
        const planType = row.getValue<string>('planType');
        if (!planType) return <span className='text-muted-foreground'>-</span>;

        return (
          <Badge variant={getPlanTypeVariant(planType)} className='capitalize'>
            {planType.toLowerCase()}
          </Badge>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Plan Type',
        variant: 'select',
        options: planTypeOptions
      }
    },
    {
      id: 'priority',
      accessorFn: (row) => row.metadata?.priority || '',
      header: ({ column }: { column: Column<RazorpayPlan, unknown> }) => (
        <DataTableColumnHeader column={column} title='Priority' />
      ),
      cell: ({ row }) => {
        const priority = row.getValue<string>('priority');
        if (!priority) return <span className='text-muted-foreground'>-</span>;

        return (
          <Badge variant={getPriorityVariant(priority)} className='capitalize'>
            {priority}
          </Badge>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Priority',
        variant: 'select',
        options: priorityOptions
      }
    },
    {
      id: 'currency',
      accessorFn: (row) => row.metadata?.currency || '',
      header: ({ column }: { column: Column<RazorpayPlan, unknown> }) => (
        <DataTableColumnHeader column={column} title='Currency' />
      ),
      cell: ({ row }) => {
        const currency = row.getValue<string>('currency');
        if (!currency) return <span className='text-muted-foreground'>-</span>;

        return (
          <Badge variant='outline' className='font-mono uppercase'>
            <CreditCard className='mr-1 h-3 w-3' />
            {currency}
          </Badge>
        );
      },
      enableSorting: true,
      enableColumnFilter: false
    },
    {
      id: 'lastSyncedAt',
      accessorFn: (row) => row.metadata?.lastSyncedAt || '',
      header: ({ column }: { column: Column<RazorpayPlan, unknown> }) => (
        <DataTableColumnHeader column={column} title='Last Synced' />
      ),
      cell: ({ row }) => {
        const lastSyncedAt = row.getValue<string>('lastSyncedAt');
        const hasErrors =
          row.original.metadata.syncErrors &&
          parseSyncErrors(row.original.metadata.syncErrors).length > 0;

        return (
          <div className='text-muted-foreground flex items-center gap-2 text-sm'>
            {hasErrors ? (
              <XCircle className='h-3 w-3 text-red-500' />
            ) : (
              <CheckCircle className='h-3 w-3 text-green-500' />
            )}
            <Calendar className='h-3 w-3' />
            <span>{formatDate(lastSyncedAt)}</span>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: false
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createRazorpayPlansColumns();
