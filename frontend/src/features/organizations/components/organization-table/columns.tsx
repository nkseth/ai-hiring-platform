'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import {
  Building,
  CheckCircle2,
  Mail,
  Globe,
  XCircle,
  MapPin,
  Text
} from 'lucide-react';
import { CellAction } from './cell-action';
import { categoryOptions } from '@/lib/constant';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';

export interface Organization {
  id: number;
  orgId: string;
  name: string;
  email: string;
  domain: string;
  uniqueId: string;
  category: string;
  industry: string;
  country: string;
  verified: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  userRole: {
    member: boolean;
    maintainer: boolean;
    creator: boolean;
  };
}

export function createFilterOptions<T>(
  data: T[],
  accessor: keyof T,
  labelFormatter?: (value: T[keyof T]) => string
) {
  // Ensure data is an array and not empty
  if (!Array.isArray(data) || data.length === 0) {
    return [];
  }
console.log('Data for filter options:', data);
  const uniqueValues = Array.from(
    new Set(data.map((item) => item[accessor]).filter(Boolean))
  );

  return uniqueValues.map((value) => ({
    label: labelFormatter ? labelFormatter(value) : String(value),
    value: String(value),
    count: data.filter((item) => item[accessor] === value).length
  }));
}

const getInitials = (name: string) => {
  return name
    .split(' ')
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export const createOrganizationColumns = (
  data: Organization[] = []
): ColumnDef<Organization>[] => {
  // Ensure data is a valid array
  const safeData = Array.isArray(data) ? data : [];
  
  // Generate filter options from actual data
  const industryOptions = createFilterOptions(
    safeData,
    'industry',
    (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
  );
  const countryOptions = createFilterOptions(safeData, 'country');
  const categoryFilterOptions = createFilterOptions(safeData, 'category');

  return [
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Organization Name' />
      ),
      cell: ({ row }) => (
 
          <div className='flex items-center gap-3'>
            <Avatar className='h-10 w-10'>
              <AvatarImage
                src={'/placeholder.svg'}
                alt={`${row.original.name} logo`}
              />
              <AvatarFallback className='bg-primary/10 text-primary font-medium'>
                {getInitials(row.getValue<string>('name'))}
              </AvatarFallback>
            </Avatar>

            <div className='flex min-w-0 flex-1 flex-col'>
              <div className='flex items-center'>
                <span className='font-medium'>{row.original.name}</span>
              </div>
            </div>
          </div>

      ),

      enableColumnFilter: false,
       enableSorting: false,
    },
    {
      id: 'domain',
      accessorKey: 'domain',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Domain' />
      ),
      cell: ({ row }) => (
        <div className='flex items-center'>
          <Globe className='text-muted-foreground mr-2 h-4 w-4' />
          <span className='font-mono text-sm'>
            {row.getValue<string>('domain')}
          </span>
        </div>
      ),
       enableSorting: false,
    },
    {
      id: 'country',
      accessorKey: 'country',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Location' />
      ),
      cell: ({ row }) => (
        <Tooltip>
          <TooltipTrigger>
            <div className='flex max-w-[150px] items-center'>
              <MapPin className='text-muted-foreground mr-2 h-4 w-4 flex-shrink-0' />
              <span className='truncate'>
                {row.getValue<string>('country')}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>{row.getValue<string>('country')}</TooltipContent>
        </Tooltip>
      ),
      enableColumnFilter: true,
      enableSorting: false,
      meta: {
        label: 'Location',
        variant: 'select',
        options: countryOptions
      }
    },
    {
      id: 'category',
      accessorKey: 'category',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Category' />
      ),
      cell: ({ row }) => {
        const category = row.getValue<string>('category');
        const categoryOption = categoryOptions.find(
          (option) => option.value === category
        );

        return (
          <Badge variant='outline' className='capitalize'>
            {categoryOption?.label || category}
          </Badge>
        );
      },
      enableColumnFilter: true,
       enableSorting: false,
      meta: {
        label: 'Category',
        variant: 'select',
        options:
          categoryFilterOptions.length > 0
            ? categoryFilterOptions
            : categoryOptions
      }
    },
    {
      id: 'industry',
      accessorKey: 'industry',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Industry' />
      ),
      cell: ({ row }) => {
        const industry = row.getValue<string>('industry');
        const industryOption = industryOptions.find(
          (option) => option.value === industry
        );

        return (
          <Badge variant='outline' className='capitalize'>
            {industryOption?.label || industry}
          </Badge>
        );
      },
      enableColumnFilter: true,
       enableSorting: false,
      meta: {
        label: 'Industry',
        variant: 'select',
        options: industryOptions
      }
    },
    {
      id: 'verified',
      accessorKey: 'verified',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => {
        const verified = row.getValue<boolean>('verified');
        const Icon = verified ? CheckCircle2 : XCircle;

        return (
          <Badge
            variant={verified ? 'default' : 'secondary'}
            className='capitalize'
          >
            <Icon className='mr-1 h-3 w-3' />
            {verified ? 'Verified' : 'Not Verified'}
          </Badge>
        );
      },
       enableSorting: false,
    },
    {
      id: 'role',
      accessorFn: (row) => row.userRole,
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Your Role' />
      ),
      cell: ({ row }) => {
        const userRole = row.original.userRole as {
          member: boolean;
          maintainer: boolean;
          creator: boolean;
        };

        let roleLabel = 'No Role';

        if (userRole) {
          if (userRole.creator) {
            roleLabel = 'Creator';
          } else if (userRole.maintainer) {
            roleLabel = 'Maintainer';
          } else if (userRole.member) {
            roleLabel = 'Member';
          }
        }

        return (
          <Badge variant='outline' className='capitalize'>
            {roleLabel}
          </Badge>
        );
      },
       enableSorting: false,
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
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
       enableSorting: false,
    },
    {
      id: 'actions',
      cell: ({ row }) => <CellAction data={row.original} />
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createOrganizationColumns();
