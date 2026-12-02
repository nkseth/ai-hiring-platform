'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { JobRequest } from '@/types/job-request';
import { StageType } from '@/types/job';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, Briefcase, Tag, Calendar, User, FileText, Clock, ThumbsUp, ThumbsDown, CheckCircle2, XCircle, Archive } from 'lucide-react';

import { LocaleLink } from '@/components/locale-link';
import { JOB_STAGE_OPTIONS } from '@/lib/constant';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { IdConverter } from '@/components/ui/id-converter';
import { JobRequestActionCell } from './action-cell';
import { cn } from '@/lib/utils';

type FilterOption = {
  label: string;
  value: string;
};

// Helper function to get stage icon and label
function stageIcon(stage: string) {
  switch (stage) {
    case StageType.DRAFT:
      return { 
        Icon: FileText, 
        color: 'text-yellow-600', 
        label: 'Draft' 
      };
    case StageType.REQUEST_DRAFT:
      return { 
        Icon: FileText, 
        color: 'text-yellow-500', 
        label: 'Approval Draft' 
      };
    case StageType.REQUEST_PENDING:
      return { 
        Icon: Clock, 
        color: 'text-blue-600', 
        label: 'Awaiting Approval' 
      };
    case StageType.REQUEST_APPROVED:
      return { 
        Icon: ThumbsUp, 
        color: 'text-green-500', 
        label: 'Approved' 
      };
    case StageType.REQUEST_REJECTED:
      return { 
        Icon: ThumbsDown, 
        color: 'text-red-500', 
        label: 'Rejected' 
      };
    case StageType.PUBLISHED:
      return {
        Icon: CheckCircle2,
        color: 'text-green-600',
        label: 'Published'
      };
    case StageType.CLOSED:
      return { 
        Icon: XCircle, 
        color: 'text-red-600', 
        label: 'Closed' 
      };
    case StageType.ARCHIVED:
      return { 
        Icon: Archive, 
        color: 'text-gray-600', 
        label: 'Archived' 
      };
    default:
      return {
        Icon: FileText,
        color: 'text-muted-foreground',
        label: String(stage)
      };
  }
}

// Helper function to extract country from location string
function extractCountry(location: string): string {
  if (!location) return '';
  
  const parts = location.split(',').map(part => part.trim());
  return parts.length > 1 ? parts[parts.length - 1] : location;
}

interface CreateJobRequestColumnsOptions {
  jobTypeOptions?: FilterOption[];
  jobCategoryOptions?: FilterOption[];
  locationOptions?: FilterOption[];
}

export const createJobRequestColumns = (options: CreateJobRequestColumnsOptions = {}): ColumnDef<JobRequest>[] => {
  const {
    jobTypeOptions = [],
    jobCategoryOptions = [],
    locationOptions = []
  } = options;

  return [
    {
      id: 'id',
      accessorKey: 'id',
      header: ({ column }: { column: Column<JobRequest, unknown> }) => (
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
      header: ({ column }: { column: Column<JobRequest, unknown> }) => (
        <DataTableColumnHeader column={column} title='Job Title' />
      ),
      cell: ({ row }) => {
        const title = row.getValue<JobRequest['title']>('title') || 'Untitled Request';
        const stage = row.original.stage;
        
        // Determine the appropriate href based on the stage
        let href = `/dashboard/job-requests/${row.original.id}`;
        
        if (stage === StageType.PUBLISHED) {
          // Redirect to candidates table if published
          href = `/dashboard/jobs/${row.original.id}`;
        } else if (stage === StageType.REQUEST_APPROVED) {
          // Redirect to edit page if approved
          href = `/dashboard/job-requests/${row.original.id}`;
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
      id: 'requester',
      accessorKey: 'requester',
      header: ({ column }: { column: Column<JobRequest, unknown> }) => (
        <DataTableColumnHeader column={column} title='Requested By' />
      ),
      cell: ({ row }) => {
        const requester = row.original.requester;
        if (!requester) return <span className='text-muted-foreground'>Unknown</span>;

        const name = `${requester.firstName} ${requester.lastName}`;
        return (
          <Tooltip>
            <TooltipTrigger>
              <div className='flex items-center gap-2 max-w-[150px]'>
                <User className='h-4 w-4 text-muted-foreground flex-shrink-0' />
                <span className='truncate'>{name}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{name}</p>
              <p className='text-xs'>{requester.email}</p>
            </TooltipContent>
          </Tooltip>
        );
      },
      enableSorting: false,
      size: 180,
      meta: {
        label: 'Requested By'
      }
    },
    {
      id: 'location',
      accessorKey: 'location',
      header: ({ column }: { column: Column<JobRequest, unknown> }) => (
        <DataTableColumnHeader column={column} title='Location' />
      ),
      cell: ({ row }) => {
        const location = row.getValue<JobRequest['location']>('location') || 'Not specified';
        return (
          <Tooltip>
            <TooltipTrigger>
              <div className='flex max-w-[150px] items-center'>
                <MapPin className='text-muted-foreground mr-2 h-4 w-4 flex-shrink-0' />
                <span className='truncate'>{location}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>{location}</TooltipContent>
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
      header: ({ column }: { column: Column<JobRequest, unknown> }) => (
        <DataTableColumnHeader column={column} title='Type' />
      ),
      cell: ({ row }) => {
        const jobType = row.getValue<JobRequest['jobType']>('jobType');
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
      header: ({ column }: { column: Column<JobRequest, unknown> }) => (
        <DataTableColumnHeader column={column} title='Category' />
      ),
      cell: ({ row }) => {
        const jobCategory = row.getValue<JobRequest['jobCategory']>('jobCategory');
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
      id: 'stage',
      accessorKey: 'stage',
      header: ({ column }: { column: Column<JobRequest, unknown> }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => {
        const stage = row.getValue<string>('stage') || row.original.stage || '';
        const { Icon, color, label } = stageIcon(stage);
        
        return (
          <Badge variant='secondary' className='flex items-center gap-1 capitalize'>
            <Icon className={cn('h-3 w-3', color)} />
            <span className='truncate'>{label}</span>
          </Badge>
        );
      },
      enableSorting: false,
      enableColumnFilter: true,
      meta: {
        label: 'Status',
        variant: 'select',
        options: JOB_STAGE_OPTIONS
      },
      size: 140
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: ({ column }: { column: Column<JobRequest, unknown> }) => (
        <DataTableColumnHeader column={column} title='Created' />
      ),
      cell: ({ row }) => {
        const createdAt = row.getValue<JobRequest['createdAt']>('createdAt');
        if (!createdAt)
          return <span className='text-muted-foreground'>N/A</span>;

        const date = new Date(createdAt);

        return (
          <div className='flex items-center text-sm text-muted-foreground'>
            <Calendar className='mr-1 h-3 w-3' />
            {formatDistanceToNow(date, { addSuffix: true })}
          </div>
        );
      },
      enableSorting: true,
      size: 140,
      meta: {
        label: 'Created'
      }
    },
    {
      id: 'actions',
      cell: ({ row }) => <JobRequestActionCell data={row.original} />,
      size: 50
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createJobRequestColumns();
