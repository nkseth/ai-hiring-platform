'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { FileText, Globe, Calendar, CheckCircle, XCircle } from 'lucide-react';
import { CellAction } from './cell-action';
import { Switch } from '@/components/ui/switch';
import { useState } from 'react';
import { toast } from 'sonner';

import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { documentFormatOptions } from '@/lib/filter-options';
import { updateDocument } from '@/lib/actions/admin/required-document';

// Define the Document type to match your data structure
interface Document {
  id: number;
  country: string;
  countryCode: string;
  name: string;
  description: string;
  allowedFormats: string[];
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  creator: {
    firstName: string;
    lastName: string;
    email: string;
    avatar: string;
  } | null;
  countryName: string;
}

// Helper function to create filter options without duplicates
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

// Helper function to get full name safely
function getFullName(firstName?: string, lastName?: string): string {
  const first = firstName?.trim() || '';
  const last = lastName?.trim() || '';
  const fullName = `${first} ${last}`.trim();
  return fullName || 'Unknown User';
}

export const createDocumentColumns = (
  data: Document[] = []
): ColumnDef<Document>[] => {
  // Generate filter options from actual data
  const countryOptions = createFilterOptions(data, 'country');

  // Create format options from actual data
  const formatOptions = (() => {
    const allFormats = data
      .flatMap((item) => item.allowedFormats || [])
      .filter(Boolean);
    const uniqueFormats = Array.from(new Set(allFormats));
    return uniqueFormats.map((format) => ({
      label: format.toUpperCase(),
      value: format.toLowerCase(),
      count: allFormats.filter((f) => f === format).length
    }));
  })();

  const statusOptions = [
    {
      label: 'Active',
      value: 'true',
      count: data.filter((d) => d.isActive).length
    },
    {
      label: 'Inactive',
      value: 'false',
      count: data.filter((d) => !d.isActive).length
    }
  ];

  const requiredOptions = [
    {
      label: 'Required',
      value: 'true',
      count: data.filter((d) => d.isRequired).length
    },
    {
      label: 'Optional',
      value: 'false',
      count: data.filter((d) => !d.isRequired).length
    }
  ];

  return [
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Document Name' />
      ),
      cell: ({ row }) => {
        const name = row.getValue<string>('name');
        const isRequired = row.original.isRequired;

        return (
          <div className='flex min-w-0 items-center gap-3'>
            <FileText className='text-muted-foreground h-4 w-4 flex-shrink-0' />
            <div className='min-w-0 flex-1'>
              <div className='flex items-center gap-2'>
                <span className='truncate font-medium' title={name}>
                  {name}
                </span>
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
      id: 'country',
      accessorKey: 'country',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Country' />
      ),
      cell: ({ row }) => {
        const country = row.getValue<string>('country');

        return (
          <div className='flex items-center space-x-2'>
            <Globe className='text-muted-foreground h-4 w-4 flex-shrink-0' />
            <div className='min-w-0'>
              <div className='font-medium'>{country}</div>
            </div>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Country',
        variant: 'select',
        options: countryOptions
      },
      minSize: 120,
      size: 150
    },
    {
      id: 'description',
      accessorKey: 'description',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Description' />
      ),
      cell: ({ row }) => {
        const description = row.getValue<string>('description');
        if (!description)
          return <span className='text-muted-foreground'>-</span>;

        return (
          <div className='max-w-[150px] truncate'>
            <span className='text-sm' title={description}>
              {description}
            </span>
          </div>
        );
      },
      enableSorting: false,
      enableColumnFilter: false,
      minSize: 150,
      size: 200
    },
    {
      id: 'allowedFormats',
      accessorKey: 'allowedFormats',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Formats' />
      ),
      cell: ({ row }) => {
        const formats = row.getValue<string[]>('allowedFormats');
        if (!formats || formats.length === 0)
          return <span className='text-muted-foreground'>-</span>;

        return (
          <div className='flex flex-wrap gap-1'>
            {formats.slice(0, 3).map((format, index) => (
              <Badge key={index} variant='secondary' className='text-xs'>
                {format.toUpperCase()}
              </Badge>
            ))}
            {formats.length > 3 && (
              <Badge variant='secondary' className='text-xs'>
                +{formats.length - 3}
              </Badge>
            )}
          </div>
        );
      },
      enableSorting: false,
      enableColumnFilter: true,
      meta: {
        label: 'Allowed Formats',
        variant: 'select',
        options:
          formatOptions.length > 0 ? formatOptions : documentFormatOptions || []
      },
      minSize: 120,
      size: 150
    },
    {
      id: 'displayOrder',
      accessorKey: 'displayOrder',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Order' />
      ),
      cell: ({ row }) => {
        const order = row.getValue<number>('displayOrder');
        return <span className='font-mono text-sm'>#{order}</span>;
      },
      enableSorting: true,
      enableColumnFilter: false,
      minSize: 70,
      size: 80
    },
    {
      id: 'isRequired',
      accessorKey: 'isRequired',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Required' />
      ),
      cell: ({ row }) => {
        const isRequired = row.getValue<boolean>('isRequired');
        return (
          <div className='flex items-center'>
            {isRequired ? (
              <Badge variant='destructive' className='flex items-center gap-1'>
                <CheckCircle className='h-3 w-3' />
                Required
              </Badge>
            ) : (
              <Badge variant='outline' className='flex items-center gap-1'>
                <XCircle className='h-3 w-3' />
                Optional
              </Badge>
            )}
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Required',
        variant: 'select',
        options: requiredOptions
      },
      minSize: 90,
      size: 110
    },
    {
      id: 'isActive',
      accessorKey: 'isActive',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => <DocumentStatusCell row={row} />,
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Status',
        variant: 'select',
        options: statusOptions
      },
      minSize: 90,
      size: 100
    },
    {
      id: 'creator',
      accessorKey: 'creator',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Created By' />
      ),
      cell: ({ row }) => {
        const creator = row.getValue<Document['creator']>('creator');

        if (!creator) {
          return (
            <div className='text-muted-foreground flex items-center gap-2'>
              <div className='bg-muted flex h-8 w-8 items-center justify-center rounded-full'>
                <span className='text-xs'>?</span>
              </div>
              <span className='text-sm'>Unknown</span>
            </div>
          );
        }

        const fullName = getFullName(creator.firstName, creator.lastName);

        return (
          <div className='flex min-w-0 items-center gap-3'>
            <UserAvatarProfile
              user={{
                firstName: creator.firstName,
                lastName: creator.lastName,
                email: creator.email,
                avatar: creator?.avatar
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
      },
      enableSorting: false,
      enableColumnFilter: false,
      minSize: 150,
      size: 180
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: ({ column }: { column: Column<Document, unknown> }) => (
        <DataTableColumnHeader column={column} title='Created' />
      ),
      cell: ({ row }) => {
        const createdAt = row.getValue<string>('createdAt');
        return (
          <div className='text-muted-foreground flex items-center text-sm'>
            <Calendar className='mr-1 h-3 w-3 flex-shrink-0' />
            <span>{formatDate(createdAt)}</span>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: false,
      minSize: 120,
      size: 140
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => <CellAction data={row.original} />,
      enableSorting: false,
      enableColumnFilter: false,
      minSize: 80,
      size: 100
    }
  ];
};

// Document Status Cell Component with Switch
const DocumentStatusCell = ({ row }: { row: any }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(row.getValue('isActive') as boolean);

  const handleStatusChange = async (checked: boolean) => {
    try {
      setIsLoading(true);
      await updateDocument(row.original.id, { isActive: checked });
      setStatus(checked);
      toast.success(
        `Document ${checked ? 'activated' : 'deactivated'} successfully`
      );
    } catch (error) {
      toast.error('Failed to update document status');
      setStatus(!checked);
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
        aria-label='Toggle document status'
      />
    </div>
  );
};

// Export the columns function for backward compatibility
export const columns = createDocumentColumns();
