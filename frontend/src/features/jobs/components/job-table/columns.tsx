'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Job } from '@/types/job';
import { StageType } from '@/types/job';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, Briefcase, Tag, Calendar } from 'lucide-react';
import { CellAction } from './action-cell';
import { LocaleLink } from '@/components/locale-link';
import { JOB_STAGE_OPTIONS } from '@/lib/constant';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { StatusCell } from './cellStatus';
import { CopyJobLinkCell } from './copy-job-link-cell';
import { CopyJobEmailCell } from './copy-job-email-cell';
import { IdConverter } from '@/components/ui/id-converter';

type FilterOption = {
  label: string;
  value: string;
};

// Helper function to extract country from location string
function extractCountry(location: string): string {
  if (!location) return '';
  
  // Split by comma and get the last part (which is typically the country)
  const parts = location.split(',').map(part => part.trim());
  
  // Return the last part as country, or the whole string if no comma
  return parts.length > 1 ? parts[parts.length - 1] : location;
}

interface CreateJobColumnsOptions {
  jobTypeOptions?: FilterOption[];
  jobCategoryOptions?: FilterOption[];
  locationOptions?: FilterOption[];
}

export const createJobColumns = (options: CreateJobColumnsOptions = {}): ColumnDef<Job>[] => {
  const {
    jobTypeOptions = [],
    jobCategoryOptions = [],
    locationOptions = []
  } = options;

  return [
    {
      id: 'id',
      accessorKey: 'id',
      header: ({ column }: { column: Column<Job, unknown> }) => (
        <DataTableColumnHeader column={column} title='ID' />
      ),
      cell: ({ row }) => (
        <div className=''>
          <IdConverter id={row.getValue<number>('id')} />
        </div>
      ),

      enableSorting: false,
      meta: {
        label: 'ID'
      }
    },
    {
      id: 'title',
      accessorKey: 'title',
      header: ({ column }: { column: Column<Job, unknown> }) => (
        <DataTableColumnHeader column={column} title='Job Title' />
      ),
      cell: ({ row }) => {
        const title = row.getValue<Job['title']>('title') || 'Untitled Job';
        const stage = row.original.stage;
        
        // Determine the appropriate href based on the stage
        let href = `/dashboard/jobs/${row.original.id}`;
        
        if (stage === StageType.DRAFT) {
          href = `/dashboard/jobs/${row.original.id}/draft`;
        } else if (
          stage === StageType.REQUEST_DRAFT ||
          stage === StageType.REQUEST_PENDING ||
          stage === StageType.REQUEST_APPROVED ||
          stage === StageType.REQUEST_REJECTED
        ) {
          // For job request stages, redirect to request editor page
          href = `/dashboard/jobs/${row.original.id}/request`;
        }
        
        return (
          <div className='max-w-[220px]'>
            <LocaleLink
              href={href}
              className='block w-full'
            >
              <div className='truncate font-medium hover:underline' title={title}>
                {title}
              </div>
            </LocaleLink>
          </div>
        );
      },

      enableColumnFilter: false,
      enableSorting: true,
      size: 250,
      meta: {
        label: 'Job Title'
      }
    },
    {
      id: 'location',
      accessorKey: 'location',
      header: ({ column }: { column: Column<Job, unknown> }) => (
        <DataTableColumnHeader column={column} title='Location' />
      ),
      cell: ({ row }) => {
        const location = row.getValue<Job['location']>('location') || 'Not specified';
        return (
          <Tooltip>
            <TooltipTrigger>
              <div className='flex max-w-[150px] items-center'>
                <MapPin className='text-muted-foreground mr-2 h-4 w-4 flex-shrink-0' />
                <span className='truncate'>{location}</span>
                <TooltipContent>{location}</TooltipContent>
              </div>
            </TooltipTrigger>
          </Tooltip>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      filterFn: (row: any, id: string, filterValue: string) => {
        const location = row.getValue(id) as string;
        if (!location) return false;
        const country = extractCountry(location || '');
        return country === filterValue;
      },
      meta: {
        label: 'Location',
        variant: 'select',
        options: locationOptions,
        icon: MapPin
      },
      size: 180
    },
    {
      id: 'jobType',
      accessorKey: 'jobType',
      header: ({ column }: { column: Column<Job, unknown> }) => (
        <DataTableColumnHeader column={column} title='Type' />
      ),
      cell: ({ row }) => {
        const jobType = row.getValue<Job['jobType']>('jobType');
        if (!jobType) return <span className='text-muted-foreground'>Not set</span>;

        return (
          <Badge variant='outline' className='capitalize'>
            {jobType}
          </Badge>
        );
      },
      enableColumnFilter: true,
      enableSorting: true,
      meta: {
        label: 'Job Type',
        variant: 'select',
        options: jobTypeOptions,
        icon: Briefcase
      },
      size: 120
    },
    {
      id: 'jobCategory',
      accessorKey: 'jobCategory',
      header: ({ column }: { column: Column<Job, unknown> }) => (
        <DataTableColumnHeader column={column} title='Category' />
      ),
      cell: ({ row }) => {
        const jobCategory = row.getValue<Job['jobCategory']>('jobCategory');
        if (!jobCategory)
          return <span className='text-muted-foreground'>Not set</span>;

        return (
          <Badge variant='outline' className='capitalize'>
            {jobCategory}
          </Badge>
        );
      },
      enableColumnFilter: true,
      enableSorting: true,
      meta: {
        label: 'Category',
        variant: 'select',
        options: jobCategoryOptions,
        icon: Tag
      },
      size: 140
    },
    {
      id: 'status',
      accessorKey: 'stage',
      header: ({ column }: { column: Column<Job, unknown> }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => <StatusCell job={row.original} />,
      enableSorting: false,
      enableColumnFilter: true,
      meta: {
        label: 'Status',
        variant: 'select',
        options: JOB_STAGE_OPTIONS
      },
      size: 120
    },
    {
      id: 'expiryDate',
      accessorKey: 'expiryDate',
      header: ({ column }: { column: Column<Job, unknown> }) => (
        <DataTableColumnHeader column={column} title='Expires' />
      ),
      cell: ({ row }) => {
        const expiryDate = row.getValue<Job['expiryDate']>('expiryDate');
        if (!expiryDate)
          return <span className='text-muted-foreground'>N/A</span>;

        const date = new Date(expiryDate);
        const isExpired = date < new Date();

        return (
          <div
            className={`flex items-center text-sm ${isExpired ? 'text-red-600' : 'text-muted-foreground'}`}
          >
            <Calendar className='mr-1 h-3 w-3' />
            {isExpired ? 'Expired ' : 'Expires '}
            {formatDistanceToNow(date, { addSuffix: true })}
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Expiry Date',
        variant: 'dateRange',
        icon: Calendar
      },
      size: 140
    },
    {
      id: 'copyJobLink',
      header: 'Apply Link',
      cell: ({ row }) => <CopyJobLinkCell job={row.original} />,
      enableSorting: false,
      enableHiding: false,
      size: 100,
      meta: {
        label: 'Apply Link'
      }
    },
    {
      id: 'jobEmail',
      header: 'Job Email',
      cell: ({ row }) => <CopyJobEmailCell job={row.original} />,
      enableSorting: false,
      enableHiding: false,
      size: 200,
      meta: {
        label: 'Job Email'
      }
    },
    {
      id: 'actions',
      cell: ({ row }) => <CellAction data={row.original} />,
      size: 50
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createJobColumns();
