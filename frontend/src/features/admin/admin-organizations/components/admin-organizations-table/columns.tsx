'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';

import { CellAction } from './cell-action';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Globe, Check, X, User, MapPin } from 'lucide-react';
import { categoryOptions } from '@/lib/constant';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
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
  creator: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    avatar: string | null;
  };
  verified: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

export function createFilterOptions<T>(
  data: T[],
  accessor: keyof T,
  labelFormatter?: (value: T[keyof T]) => string
) {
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
export function getFullName(firstName?: string, lastName?: string): string {
  const first = firstName?.trim() || '';
  const last = lastName?.trim() || '';
  const fullName = `${first} ${last}`.trim();
  return fullName || 'Unknown User';
}

export const createOrganizationColumns = (
  data: Organization[] = []
): ColumnDef<Organization>[] => {
  // Generate filter options from actual data
  const industryOptions = createFilterOptions(
    data,
    'industry',
    (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
  );
  const categoryOptions = createFilterOptions(
    data,
    'category',
    (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
  );
  const countryOptions = createFilterOptions(data, 'country');
  return [
    {
      id: 'id',
      accessorKey: 'id',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='ID' />
      ),
      cell: ({ row }) => <div className='font-mono'>{row.getValue('id')}</div>,
      enableColumnFilter: false,
      enableSorting: false,
      size: 80,
      minSize: 60
    },
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Organization' />
      ),
      cell: ({ row }) => (
        <div className='flex items-center gap-3'>
          <Avatar className='h-10 w-10'>
            <AvatarImage src={'/placeholder.svg'} alt={` logo`} />
            <AvatarFallback className='bg-primary/10 text-primary font-medium'>
              {getInitials(row.getValue<string>('name'))}
            </AvatarFallback>
          </Avatar>

          <div className='flex min-w-0 flex-1 flex-col'>
            <span>{row.original.name}</span>
          </div>
        </div>
      ),
      enableColumnFilter: false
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
      )
    },
    {
      id: 'country',
      accessorKey: 'country',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Country' />
      ),
      cell: ({ row }) => (
        <Tooltip>
          <TooltipTrigger>
            <div className='flex max-w-[150px] items-center'>
              <MapPin className='text-muted-foreground mr-2 h-4 w-4 flex-shrink-0' />
              <span className='truncate'>
                {row.getValue<string>('country')}
              </span>
              <TooltipContent>{row.getValue<string>('country')}</TooltipContent>
            </div>
          </TooltipTrigger>
        </Tooltip>
      ),
      enableColumnFilter: true,
      meta: {
        label: 'Country',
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
      cell: ({ row }) => (
        <Badge variant='outline' className='capitalize'>
          {row.getValue<string>('category')}
        </Badge>
      ),
      enableColumnFilter: true,
      meta: {
        label: 'Category',
        variant: 'select',
        options: categoryOptions
      }
    },
    {
      id: 'industry',
      accessorKey: 'industry',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Industry' />
      ),
      cell: ({ row }) => (
        <Badge variant='outline' className='capitalize'>
          {row.getValue<string>('industry')}
        </Badge>
      ),
      enableColumnFilter: true,
      meta: {
        label: 'Industry',
        variant: 'select',
        options: industryOptions // Now using dynamic options from actual data
      }
    },
    {
      id: 'verified',
      accessorKey: 'verified',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Verified' />
      ),
      cell: ({ row }) => {
        const verified = row.getValue<boolean>('verified');
        const Icon = verified ? Check : X;

        return (
          <Badge
            variant={verified ? 'default' : 'secondary'}
            className='capitalize'
          >
            <Icon className='mr-1 h-3 w-3' />
            {verified ? 'Verified' : 'Unverified'}
          </Badge>
        );
      }
    },
    {
      id: 'creator',
      accessorKey: 'creator',
      header: ({ column }: { column: Column<Organization, unknown> }) => (
        <DataTableColumnHeader column={column} title='Creator' />
      ),
      cell: ({ row }) => {
        const creator = row.original.creator;
        const fullName = getFullName(creator.firstName, creator.lastName);

        return (
          <div className='flex min-w-0 items-center gap-3'>
            <UserAvatarProfile
              user={{
                firstName: creator.firstName,
                lastName: creator.lastName,
                email: creator.email,
                avatar: null
              }}
              className='h-8 w-8 flex-shrink-0'
            />
            <div className='min-w-0 flex-1'>
              <div className='truncate font-medium' title={fullName}>
                {fullName}
              </div>
              <div
                className='text-muted-foreground truncate text-xs'
                title={creator.email}
              >
                {creator.email}
              </div>
            </div>
          </div>
        );
      }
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
      }
    },
    {
      id: 'actions',
      cell: ({ row }) => <CellAction data={row.original} />
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createOrganizationColumns();
