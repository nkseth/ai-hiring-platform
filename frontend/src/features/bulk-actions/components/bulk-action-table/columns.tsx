'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow, format } from 'date-fns';
import {
  ArrowRight,
  Mail,
  Download,
  Archive,
  Phone,
  PhoneOff,
  PhoneForwarded,
  ClipboardCheck,
  Zap,
  Loader2
} from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import type { BulkActionResponse } from '@/lib/actions/bulk-operations';

const ACTION_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  ADVANCE_STAGE: ArrowRight,
  SEND_NOTIFICATION: Mail,
  EXPORT_DATA: Download,
  ARCHIVE_CANDIDATES: Archive,
  SCHEDULE_SCREENING_CALL: Phone,
  CANCEL_SCREENING_CALL: PhoneOff,
  RESCHEDULE_SCREENING_CALL: PhoneForwarded,
  ADD_TO_ASSESSMENT: ClipboardCheck
};

const ACTION_LABELS: Record<string, string> = {
  ADVANCE_STAGE: 'Advance Stage',
  SEND_NOTIFICATION: 'Send Notification',
  EXPORT_DATA: 'Export Data',
  ARCHIVE_CANDIDATES: 'Archive',
  SCHEDULE_SCREENING_CALL: 'Schedule Screening',
  CANCEL_SCREENING_CALL: 'Cancel Screening',
  RESCHEDULE_SCREENING_CALL: 'Reschedule Screening',
  ADD_TO_ASSESSMENT: 'Add to Assessment'
};

const ACTION_COLOR_CLASSES: Record<string, string> = {
  ADVANCE_STAGE: 'text-green-600 dark:text-green-400 bg-green-500/10',
  SEND_NOTIFICATION: 'text-blue-600 dark:text-blue-400 bg-blue-500/10',
  EXPORT_DATA: 'text-purple-600 dark:text-purple-400 bg-purple-500/10',
  ARCHIVE_CANDIDATES: 'text-slate-600 dark:text-slate-400 bg-slate-500/10',
  SCHEDULE_SCREENING_CALL: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10',
  CANCEL_SCREENING_CALL: 'text-red-600 dark:text-red-400 bg-red-500/10',
  RESCHEDULE_SCREENING_CALL: 'text-teal-600 dark:text-teal-400 bg-teal-500/10',
  ADD_TO_ASSESSMENT: 'text-amber-600 dark:text-amber-400 bg-amber-500/10'
};

const STATUS_OPTIONS = [
  { label: 'Pending', value: 'PENDING' },
  { label: 'Queued', value: 'QUEUED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Failed', value: 'FAILED' },
  { label: 'Cancelled', value: 'CANCELLED' }
];

const ACTION_TYPE_OPTIONS = Object.entries(ACTION_LABELS).map(
  ([value, label]) => ({
    label,
    value
  })
);

const STATUS_BADGE_CLASSES: Record<string, string> = {
  PENDING:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-300 dark:border-yellow-700',
  QUEUED:
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-300 dark:border-blue-700',
  IN_PROGRESS:
    'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-300 dark:border-indigo-700',
  COMPLETED:
    'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-300 dark:border-green-700',
  FAILED:
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-300 dark:border-red-700',
  CANCELLED:
    'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400 border-gray-300 dark:border-gray-700'
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  QUEUED: 'Queued',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled'
};

interface CreateColumnsOptions {
  jobId?: number;
}

export const createBulkActionColumns = (
  options: CreateColumnsOptions
): ColumnDef<BulkActionResponse>[] => {
  const { jobId } = options;
  const isGlobalView = !jobId || jobId === 0;

  const columns: ColumnDef<BulkActionResponse>[] = [
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }: { column: Column<BulkActionResponse, unknown> }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => {
        const actionType = row.original.actionType;
        const Icon = ACTION_ICONS[actionType] || Zap;
        const colorClass = ACTION_COLOR_CLASSES[actionType] || '';
        const rowJobId = row.original.jobId || jobId;

        return (
          <LocaleLink
            href={`/dashboard/jobs/${rowJobId}/bulk-actions/${row.original.id}`}
            className='flex items-center gap-3'
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${colorClass}`}
            >
              <Icon className='h-4 w-4' />
            </div>
            <div className='min-w-0'>
              <p className='truncate text-sm font-medium hover:underline'>
                {row.original.name}
              </p>
              <p className='text-muted-foreground text-xs'>
                {ACTION_LABELS[actionType] || actionType}
              </p>
            </div>
          </LocaleLink>
        );
      },
      enableColumnFilter: false,
      enableSorting: true,
      meta: {
        label: 'Name'
      },
      size: 280
    }
  ];

  if (isGlobalView) {
    columns.push({
      id: 'job',
      accessorKey: 'jobTitle',
      header: ({ column }: { column: Column<BulkActionResponse, unknown> }) => (
        <DataTableColumnHeader column={column} title='Job' />
      ),
      cell: ({ row }) => {
        const { jobTitle, jobId: rowJobId } = row.original;
        if (jobTitle) {
          return (
            <LocaleLink
              href={`/dashboard/jobs/${rowJobId}`}
              className='text-sm font-medium hover:underline'
            >
              {jobTitle}
            </LocaleLink>
          );
        }
        return <span className='text-muted-foreground'>-</span>;
      },
      enableColumnFilter: false,
      enableSorting: true,
      meta: {
        label: 'Job'
      },
      size: 180
    });
  }

  columns.push(
    {
      id: 'actionType',
      accessorKey: 'actionType',
      header: ({ column }: { column: Column<BulkActionResponse, unknown> }) => (
        <DataTableColumnHeader column={column} title='Type' />
      ),
      cell: ({ row }) => {
        const actionType = row.original.actionType;
        return (
          <Badge variant='outline' className='text-xs capitalize'>
            {ACTION_LABELS[actionType] || actionType}
          </Badge>
        );
      },
      enableColumnFilter: true,
      enableSorting: false,
      meta: {
        label: 'Action Type',
        variant: 'select' as const,
        options: ACTION_TYPE_OPTIONS,
        icon: Zap
      },
      size: 160
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: ({ column }: { column: Column<BulkActionResponse, unknown> }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => {
        const status = row.original.status;
        const badgeClass = STATUS_BADGE_CLASSES[status] || '';
        const label = STATUS_LABELS[status] || status;

        return (
          <Badge
            variant='outline'
            className={`text-[11px] font-medium ${badgeClass}`}
          >
            {status === 'IN_PROGRESS' && (
              <Loader2 className='mr-1 h-3 w-3 animate-spin' />
            )}
            {label}
          </Badge>
        );
      },
      enableColumnFilter: true,
      enableSorting: false,
      meta: {
        label: 'Status',
        variant: 'select' as const,
        options: STATUS_OPTIONS
      },
      size: 130
    },
    {
      id: 'progress',
      header: 'Progress',
      cell: ({ row }) => {
        const { processedCount, totalCount } = row.original;
        const progress =
          totalCount > 0 ? Math.round((processedCount / totalCount) * 100) : 0;

        return (
          <div className='flex items-center gap-2'>
            <div className='bg-muted h-1.5 w-16 overflow-hidden rounded-full'>
              <div
                className='bg-primary h-full rounded-full transition-all duration-300'
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className='text-muted-foreground w-8 text-right text-xs'>
              {progress}%
            </span>
          </div>
        );
      },
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Progress'
      },
      size: 120
    },
    {
      id: 'successCount',
      accessorKey: 'successCount',
      header: ({ column }: { column: Column<BulkActionResponse, unknown> }) => (
        <DataTableColumnHeader column={column} title='Success' />
      ),
      cell: ({ row }) => (
        <div className='text-center'>
          <span className='text-sm font-medium text-green-600 dark:text-green-400'>
            {row.original.successCount}
          </span>
          <span className='text-muted-foreground text-xs'>
            /{row.original.totalCount}
          </span>
        </div>
      ),
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Success Count'
      },
      size: 90
    },
    {
      id: 'failedCount',
      accessorKey: 'failedCount',
      header: ({ column }: { column: Column<BulkActionResponse, unknown> }) => (
        <DataTableColumnHeader column={column} title='Failed' />
      ),
      cell: ({ row }) => (
        <div className='text-center'>
          {row.original.failedCount > 0 ? (
            <span className='text-sm font-medium text-red-600 dark:text-red-400'>
              {row.original.failedCount}
            </span>
          ) : (
            <span className='text-muted-foreground text-sm'>0</span>
          )}
        </div>
      ),
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Failed Count'
      },
      size: 80
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: ({ column }: { column: Column<BulkActionResponse, unknown> }) => (
        <DataTableColumnHeader column={column} title='Created' />
      ),
      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);
        return (
          <div>
            <div className='text-sm'>{format(date, 'MMM d, yyyy')}</div>
            <div className='text-muted-foreground text-xs'>
              {formatDistanceToNow(date, { addSuffix: true })}
            </div>
          </div>
        );
      },
      enableSorting: true,
      enableColumnFilter: false,
      meta: {
        label: 'Created At'
      },
      size: 140
    }
  );

  return columns;
};
