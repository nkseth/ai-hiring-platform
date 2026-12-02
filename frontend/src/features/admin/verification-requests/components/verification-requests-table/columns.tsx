'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import {
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Mail,
  User
} from 'lucide-react';
import { EnhancedActionCell } from '../../../verification-review/components/enhanced-action-cell';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserAvatarProfile } from '@/components/user-avatar-profile';

// Define the VerificationRequest type to match your data structure
export interface VerificationRequest {
  id: number;
  organizationId: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW';
  submittedAt: string;
  reviewedAt: string | null;
  reviewedBy: number | null;
  organization: {
    id: number;
    name: string;
    email: string;
    category: 'STARTUP' | 'SME' | 'ENTERPRISE' | 'NON_PROFIT';
    industry: string;
  };
  reviewer: {
    firstName: string;
    lastName: string;
    email: string;
  } | null;
}

// Fixed filter options function to prevent duplicates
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
    .filter(Boolean); // Remove null/undefined values

  // Use Set to get unique values, then convert back to array
  const uniqueValues = Array.from(new Set(values));

  return uniqueValues.map((value) => ({
    label: labelFormatter ? labelFormatter(value) : String(value),
    value: String(value),
    count: values.filter((v) => v === value).length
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

// Helper function to get status badge variant
function getStatusVariant(status: string) {
  switch (status) {
    case 'APPROVED':
      return 'default';
    case 'REJECTED':
      return 'destructive';
    case 'PENDING':
      return 'secondary';
    case 'UNDER_REVIEW':
      return 'outline';
    default:
      return 'secondary';
  }
}

// Helper function to get status icon
function getStatusIcon(status: string) {
  switch (status) {
    case 'APPROVED':
      return CheckCircle;
    case 'REJECTED':
      return XCircle;
    case 'PENDING':
    case 'UNDER_REVIEW':
      return Clock;
    default:
      return Clock;
  }
}

export const createVerificationRequestColumns = (
  data: VerificationRequest[] = []
): ColumnDef<VerificationRequest>[] => {
  // Fixed filter options generation to prevent duplicates
  const categoryOptions = createFilterOptions(
    data,
    (item) => item.organization?.category,
    (category) =>
      category?.charAt(0).toUpperCase() +
      category?.slice(1).toLowerCase().replace('_', ' ')
  );

  const industryOptions = createFilterOptions(
    data,
    (item) => item.organization?.industry,
    (industry) => industry
  );

  const statusOptions = createFilterOptions(
    data,
    (item) => item.status,
    (status) => String(status).toLowerCase().replace('_', ' ')
  );

  return [
    {
      id: 'organization',
      accessorKey: 'organization',
      header: ({
        column
      }: {
        column: Column<VerificationRequest, unknown>;
      }) => <DataTableColumnHeader column={column} title='Organization' />,
      cell: ({ row }) => {
        const organization =
          row.getValue<VerificationRequest['organization']>('organization');
        if (!organization)
          return (
            <div className='text-muted-foreground'>Unknown Organization</div>
          );

        return (
          <div className='flex items-center gap-3'>
            <Avatar className='h-10 w-10'>
              <AvatarImage
                src={'/placeholder.svg'}
                alt={`${organization.name} logo`}
              />
              <AvatarFallback className='bg-primary/10 text-primary font-medium'>
                {getInitials(organization.name)}
              </AvatarFallback>
            </Avatar>
            <div className='flex min-w-0 flex-1 flex-col'>
              <span className='font-medium'>{organization.name}</span>
            </div>
          </div>
        );
      },
      enableColumnFilter: false,
      enableSorting: true
    },
    {
      id: 'category',
      accessorFn: (row) => row.organization?.category || '',
      header: ({
        column
      }: {
        column: Column<VerificationRequest, unknown>;
      }) => <DataTableColumnHeader column={column} title='Category' />,
      cell: ({ row }) => {
        const category = row.getValue<string>('category');
        if (!category) return <div className='text-muted-foreground'>N/A</div>;
        return (
          <Badge variant='outline' className='capitalize'>
            {category.toLowerCase().replace('_', ' ')}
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
      id: 'industry',
      accessorFn: (row) => row.organization?.industry || '',
      header: ({
        column
      }: {
        column: Column<VerificationRequest, unknown>;
      }) => <DataTableColumnHeader column={column} title='Industry' />,
      cell: ({ row }) => {
        const industry = row.getValue<string>('industry');
        if (!industry) return <span className='text-muted-foreground'>-</span>;
        return (
          <Badge variant='outline' className='capitalize'>
            {industry}
          </Badge>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Industry',
        variant: 'select',
        options: industryOptions
      }
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: ({
        column
      }: {
        column: Column<VerificationRequest, unknown>;
      }) => <DataTableColumnHeader column={column} title='Status' />,
      cell: ({ row }) => {
        const status = row.getValue<string>('status');
        const StatusIcon = getStatusIcon(status);
        return (
          <Badge
            variant={getStatusVariant(status)}
            className='flex w-fit items-center gap-1'
          >
            <StatusIcon className='h-3 w-3' />
            {status.toLowerCase().replace('_', ' ')}
          </Badge>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Status',
        variant: 'select',
        options: statusOptions
      }
    },
    {
      id: 'reviewer',
      accessorKey: 'reviewer',
      header: ({
        column
      }: {
        column: Column<VerificationRequest, unknown>;
      }) => <DataTableColumnHeader column={column} title='Reviewer' />,
      cell: ({ row }) => {
        const reviewer = row.original.reviewer;

        // Handle null reviewer case
        if (!reviewer) {
          return (
            <div className='text-muted-foreground flex items-center gap-2'>
              <User className='h-4 w-4' />
              <span className='text-sm'>Not assigned</span>
            </div>
          );
        }

        const fullName = getFullName(reviewer.firstName, reviewer.lastName);
        return (
          <div className='flex min-w-0 items-center gap-3'>
            <UserAvatarProfile
              user={{
                firstName: reviewer.firstName,
                lastName: reviewer.lastName,
                email: reviewer.email,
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
                title={reviewer.email}
              >
                {reviewer.email}
              </div>
            </div>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: false
    },
    {
      id: 'submittedAt',
      accessorKey: 'submittedAt',
      header: ({
        column
      }: {
        column: Column<VerificationRequest, unknown>;
      }) => <DataTableColumnHeader column={column} title='Submitted' />,
      cell: ({ row }) => {
        const submittedAt = row.getValue<string>('submittedAt');
        return (
          <div className='text-muted-foreground flex items-center text-sm'>
            <Calendar className='mr-1 h-3 w-3 flex-shrink-0' />
            <span>{formatDate(submittedAt)}</span>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: false
    },
    {
      id: 'reviewedAt',
      accessorKey: 'reviewedAt',
      header: ({
        column
      }: {
        column: Column<VerificationRequest, unknown>;
      }) => <DataTableColumnHeader column={column} title='Reviewed' />,
      cell: ({ row }) => {
        const reviewedAt = row.getValue<string>('reviewedAt');
        return (
          <div className='text-muted-foreground flex items-center text-sm'>
            <Calendar className='mr-1 h-3 w-3 flex-shrink-0' />
            <span>{formatDate(reviewedAt)}</span>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: false
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => <EnhancedActionCell verificationRequest={row.original} />,
      enableSorting: false,
      enableColumnFilter: false
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createVerificationRequestColumns();
