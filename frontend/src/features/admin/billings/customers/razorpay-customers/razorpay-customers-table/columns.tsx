'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Calendar, Mail } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';

// Define the RazorpayCostomer type based on your data structure
export interface RazorpayCostomer {
  id: string;
  email: string;
  name: string | null;
  created: string;
  metadata: Record<string, any>;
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

// Helper function to get initials from name or email
function getInitials(name: string | null, email: string): string {
  if (name && name.trim()) {
    return name
      .trim()
      .split(' ')
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  // Fallback to email initials
  return email.split('@')[0].slice(0, 2).toUpperCase();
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

// Helper function to format absolute date
function formatAbsoluteDate(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'Invalid date';
  }
}

// Helper function to extract domain from email
function getEmailDomain(email: string): string {
  return email.split('@')[1] || '';
}

export const createRazorpayCostomersColumns = (
  data: RazorpayCostomer[] = []
): ColumnDef<RazorpayCostomer>[] => {
  // Create filter options
  const domainOptions = createFilterOptions(
    data,
    (item) => getEmailDomain(item.email),
    (domain) => domain
  );

  return [
    {
      id: 'customer',
      accessorKey: 'name',
      header: ({ column }: { column: Column<RazorpayCostomer, unknown> }) => (
        <DataTableColumnHeader column={column} title='Customer' />
      ),
      cell: ({ row }) => {
        const customer = row.original;
        const displayName =
          customer.name && customer.name.trim()
            ? customer.name
            : 'Unnamed Customer';
        const initials = getInitials(customer.name, customer.email);

        return (
          <div className='flex items-center gap-3'>
            <Avatar className='h-10 w-10'>
              <AvatarImage
                src={`/placeholder.svg?height=40&width=40&text=${initials}`}
                alt={displayName}
              />
              <AvatarFallback className='bg-primary/10 text-primary font-medium'>
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className='flex min-w-0 flex-1 flex-col'>
              <div className='flex items-center gap-2'>
                <span className='font-medium'>{displayName}</span>
              </div>
              <div className='text-muted-foreground mt-0.5 flex items-center gap-1 text-sm'>
                <Mail className='h-3 w-3 flex-shrink-0' />
                <span className='truncate'>{customer.email}</span>
              </div>
              <div className='text-muted-foreground mt-0.5 flex items-center gap-1 text-xs'>
                <span>ID: {customer.id}</span>
              </div>
            </div>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: false
    },
    {
      id: 'email',
      accessorKey: 'email',
      header: ({ column }: { column: Column<RazorpayCostomer, unknown> }) => (
        <DataTableColumnHeader column={column} title='Email' />
      ),
      cell: ({ row }) => {
        const email = row.getValue<string>('email');

        return (
          <div className='flex flex-col'>
            <span className='font-medium'>{email}</span>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      filterFn: (row, id, value) => {
        const email = row.getValue<string>(id);
        return email.toLowerCase().includes(value.toLowerCase());
      }
    },
    {
      id: 'domain',
      accessorFn: (row) => getEmailDomain(row.email),
      header: ({ column }: { column: Column<RazorpayCostomer, unknown> }) => (
        <DataTableColumnHeader column={column} title='Domain' />
      ),
      cell: ({ row }) => {
        const domain = row.getValue<string>('domain');
        if (!domain) return <span className='text-muted-foreground'>-</span>;

        return (
          <Badge variant='secondary' className='font-mono'>
            @{domain}
          </Badge>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Domain',
        variant: 'select',
        options: domainOptions
      }
    },

    {
      id: 'created',
      accessorKey: 'created',
      header: ({ column }: { column: Column<RazorpayCostomer, unknown> }) => (
        <DataTableColumnHeader column={column} title='Created' />
      ),
      cell: ({ row }) => {
        const created = row.getValue<string>('created');

        return (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <div className='text-muted-foreground flex items-center gap-2 text-sm'>
                  <Calendar className='h-3 w-3 flex-shrink-0' />
                  <span>{formatDate(created)}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{formatAbsoluteDate(created)}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      },
      enableSorting: true,
      enableColumnFilter: false,
      sortingFn: (rowA, rowB) => {
        const dateA = new Date(rowA.getValue<string>('created'));
        const dateB = new Date(rowB.getValue<string>('created'));
        return dateA.getTime() - dateB.getTime();
      }
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createRazorpayCostomersColumns();
