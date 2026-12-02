'use client';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Phone, Calendar } from 'lucide-react';
import { CellAction } from './cell-action';
import { Switch } from '@/components/ui/switch';
import { useState } from 'react';
import { toast } from 'sonner';
import { updateAdminUser } from '@/lib/actions/admin/admin-user';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { getFullName } from '@/features/members/components/member-table/columns';
import { AdminRolePopover } from '../admin-role-popover';

// Helper function to create filter options from data
function createFilterOptions<T>(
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

// Static filter options for boolean fields
const statusOptions = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' }
];

const verificationOptions = [
  { label: 'Verified', value: 'true' },
  { label: 'Not Verified', value: 'false' }
];

const claimedOptions = [
  { label: 'Claimed', value: 'true' },
  { label: 'Not Claimed', value: 'false' }
];

// Static filter options for role
const roleOptions = [
  { label: 'User', value: 'USER' },
  { label: 'Admin', value: 'ADMIN' }
];

// Dynamic column creation function
export const createAdminUsersColumns = (data: any[] = []): ColumnDef<any>[] => {
  // Create dynamic filter options based on actual data
  const titleOptions = createFilterOptions(
    data,
    (item) => item.title,
    (title) => title
  );

  return [
    {
      id: 'id',
      accessorKey: 'id',
      header: ({ column }: { column: Column<any, unknown> }) => (
        <DataTableColumnHeader column={column} title='ID' />
      ),
      cell: ({ row }) => <div className='font-mono'>{row.getValue('id')}</div>,
      enableColumnFilter: false,
      enableSorting: false,
      size: 80,
      minSize: 60
    },
    {
      id: 'user',
      accessorKey: 'user',
      header: ({ column }: { column: Column<any, unknown> }) => (
        <DataTableColumnHeader column={column} title='User' />
      ),
      cell: ({ row }) => {
        const firstName = row.original.firstName;
        const lastName = row.original.lastName;
        const email = row.original.email;
        const avatar = row.original.avatar;

        const fullName = getFullName(firstName, lastName);

        return (
          <div className='flex min-w-0 items-center gap-3'>
            <UserAvatarProfile
              user={{ firstName, lastName, email, avatar }}
              className='h-8 w-8 flex-shrink-0'
            />
            <div className='min-w-0 flex-1'>
              <div className='truncate font-medium' title={fullName}>
                {fullName}
              </div>
              <div
                className='text-muted-foreground truncate text-xs'
                title={email}
              >
                {email}
              </div>
            </div>
          </div>
        );
      },
      enableColumnFilter: false,
      enableSorting: true,
      minSize: 200,
      size: 250
    },
    {
      id: 'phone',
      accessorKey: 'phone',
      header: ({ column }: { column: Column<any, unknown> }) => (
        <DataTableColumnHeader column={column} title='Phone' />
      ),
      cell: ({ row }) => (
        <div className='flex items-center'>
          <Phone className='text-muted-foreground mr-2 h-4 w-4' />
          <div className='font-medium'>{row.getValue<string>('phone')}</div>
        </div>
      ),
      enableColumnFilter: false, // Phone numbers are usually too unique to filter
      enableSorting: true
    },
    {
      id: 'title',
      accessorKey: 'title',
      header: ({ column }: { column: Column<any, unknown> }) => (
        <DataTableColumnHeader column={column} title='Title' />
      ),
      cell: ({ row }) => {
        const title = row.getValue<string>('title');
        if (!title) return <div className='text-muted-foreground'>N/A</div>;

        return (
          <div className=''>
            <div className='font-medium'>{title}</div>
          </div>
        );
      },
      enableColumnFilter: true,
      enableSorting: true,
      meta: {
        label: 'Title',
        variant: 'select',
        options: titleOptions
      }
    },
    {
      id: 'role',
      accessorKey: 'role',
      header: ({ column }: { column: Column<any, unknown> }) => (
        <DataTableColumnHeader column={column} title='Role' />
      ),
      cell: ({ row }) => (
        <AdminRolePopover
          user={{
            id: row.original.id,
            role: row.original.role,
            firstName: row.original.firstName,
            lastName: row.original.lastName
          }}
        />
      ),
      enableColumnFilter: true,
      enableSorting: true,
      meta: {
        label: 'Role',
        variant: 'select',
        options: roleOptions
      }
    },
    {
      id: 'accountStatus',
      accessorKey: 'accountStatus',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Account Status' />
      ),
      cell: ({ row }) => (
        <StatusCell row={row} field='accountStatus' label='Account' />
      ),
      enableColumnFilter: true,
      enableSorting: true,
      meta: {
        label: 'Account Status',
        variant: 'select',
        options: statusOptions
      }
    },
    {
      id: 'emailVerified',
      accessorKey: 'emailVerified',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Email Verified' />
      ),
      cell: ({ row }) => (
        <StatusCell row={row} field='emailVerified' label='Email' />
      ),
      enableColumnFilter: true,
      enableSorting: true,
      meta: {
        label: 'Email Verified',
        variant: 'select',
        options: verificationOptions
      }
    },
    {
      id: 'mobileVerified',
      accessorKey: 'mobileVerified',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Mobile Verified' />
      ),
      cell: ({ row }) => (
        <StatusCell row={row} field='mobileVerified' label='Mobile' />
      ),
      enableColumnFilter: true,
      enableSorting: true,
      meta: {
        label: 'Mobile Verified',
        variant: 'select',
        options: verificationOptions
      }
    },
    {
      id: 'claimed',
      accessorKey: 'claimed',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Claimed' />
      ),
      cell: ({ row }) => (
        <StatusCell row={row} field='claimed' label='Profile' />
      ),
      enableColumnFilter: true,
      enableSorting: true,
      meta: {
        label: 'Claimed',
        variant: 'select',
        options: claimedOptions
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
          <div className='flex items-center'>
            <Calendar className='text-muted-foreground mr-2 h-4 w-4' />
            <div className='text-muted-foreground'>
              {formatDistanceToNow(date, { addSuffix: true })}
            </div>
          </div>
        );
      },
      enableColumnFilter: false,
      enableSorting: true
    },
    {
      id: 'actions',
      cell: ({ row }) => <CellAction data={row.original} />,
      enableColumnFilter: false,
      enableSorting: false
    }
  ];
};

// Generic Status Cell Component for boolean fields
const StatusCell = ({
  row,
  field,
  label
}: {
  row: any;
  field: string;
  label: string;
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(row.getValue(field) as boolean);

  const handleStatusChange = async (checked: boolean) => {
    try {
      setIsLoading(true);
      const result = await updateAdminUser(row.original.id, { [field]: checked });
      
      if (result.success) {
        setStatus(checked);
        // Show custom success message since the generic one might not be as descriptive
        toast.success(`${label} ${checked ? 'activated' : 'deactivated'} successfully`);
      } else {
        // Revert status on failure
        setStatus(!checked);
        toast.error(result.error || `Failed to update ${label.toLowerCase()}`);
      }
    } catch (error) {
      // Revert status on error
      setStatus(!checked);
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='flex items-center'>
      <Switch
        checked={status}
        onCheckedChange={handleStatusChange}
        disabled={isLoading}
        aria-label={`Toggle ${label.toLowerCase()}`}
      />
    </div>
  );
};

// Export the columns function for backward compatibility
export const columns = createAdminUsersColumns();
