'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import {
  CheckCircle,
  XCircle,
  Clock,
  Users,
  Calendar,
  Code,
  HelpCircle,
  FileText
} from 'lucide-react';
import { CellAction } from './action-cell';
import { LocaleLink } from '@/components/locale-link';
import { ASSESSMENT_TYPE, ASSESSMENT_STATUS } from '@/types/assessment';

// Define the Assessment type to match your data structure
export interface Assessment {
  assessment_id: number;
  assessment_name: string;
  assessment_status: number;
  assessment_min_percentage: number;
  assessment_duration: string;
  assessment_start_time: string;
  assessment_end_time: string;
  assessment_summary: {
    total_candidates: number;
    not_started: number;
    started: number;
    passed: number;
    failed: number;
  };
  assessment_type: number;
  is_active: boolean;
  hex_token: string;
  is_proctored: boolean;
  is_flexi_end: boolean;
}

// Helper function to get status badge variant
function getStatusVariant(statusId: number | string) {
  let numericStatusId: number;
  
  if (typeof statusId === 'string') {
    // Map string status names to IDs
    const statusByName = ASSESSMENT_STATUS.find((s) => s.name.toLowerCase() === statusId.toLowerCase());
    numericStatusId = statusByName ? statusByName.id : 0;
  } else {
    numericStatusId = statusId;
  }
  
  switch (numericStatusId) {
    case 2: // Active
      return 'default';
    case 1: // Expired
      return 'destructive';
    case 8: // Draft
      return 'secondary';
    case 3: // Started/Scheduled
      return 'outline';
    default:
      return 'secondary';
  }
}

// Helper function to get status icon
function getStatusIcon(statusId: number | string) {
  let numericStatusId: number;
  
  if (typeof statusId === 'string') {
    // Map string status names to IDs
    const statusByName = ASSESSMENT_STATUS.find((s) => s.name.toLowerCase() === statusId.toLowerCase());
    numericStatusId = statusByName ? statusByName.id : 0;
  } else {
    numericStatusId = statusId;
  }
  
  switch (numericStatusId) {
    case 2: // Active
      return CheckCircle;
    case 1: // Expired
      return XCircle;
    case 8: // Draft
    case 3: // Started/Scheduled
      return Clock;
    default:
      return Clock;
  }
}

// Helper function to get assessment type name
function getAssessmentTypeName(typeId: number): string {
  const type = ASSESSMENT_TYPE.find((t) => t.id === typeId);
  return type ? type.name : 'Unknown';
}

// Helper function to get assessment status name
function getAssessmentStatusName(statusId: number | string): string {
  // If it's already a string name, return it directly
  if (typeof statusId === 'string') {
    // Check if the string matches any of our known status names
    const statusByName = ASSESSMENT_STATUS.find((s) => s.name.toLowerCase() === statusId.toLowerCase());
    return statusByName ? statusByName.name : statusId;
  }
  
  // If it's a number, find by ID
  const numericStatusId = typeof statusId === 'string' ? parseInt(statusId, 10) : statusId;
  const status = ASSESSMENT_STATUS.find((s) => s.id === numericStatusId);
  return status ? status.name : `Unknown (${statusId})`;
}

// Helper function to get assessment type icon
function getAssessmentTypeIcon(typeId: number) {
  switch (typeId) {
    case 1:
      return Code;
    case 2:
      return HelpCircle;
    case 4:
      return FileText;
    default:
      return FileText;
  }
}

// Helper function to format date
function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return 'Invalid Date';
  }
}

// Assessment name cell that navigates to candidates page
function AssessmentNameCell({ assessment }: { assessment: Assessment }) {
  return (
    <div className='flex flex-col gap-1'>
      <LocaleLink
        href={`/dashboard/assessments/create/${assessment.assessment_id}`}
      >
        <span
          className='hover:text-primary max-w-[200px] truncate font-medium'
          title={assessment.assessment_name}
        >
          {assessment.assessment_name}
        </span>
      </LocaleLink>
      <div className='text-muted-foreground flex items-center gap-2 text-xs'>
        <Clock className='h-3 w-3' />
        <span>{assessment.assessment_duration}</span>
      </div>
    </div>
  );
}


export const createAssessmentColumns = (): ColumnDef<Assessment>[] => {
  // Updated filter options for status - using numeric IDs as values to match backend expectations
  const statusOptions = ASSESSMENT_STATUS.map((status) => ({
    label: status.name,
    value: status.id.toString()
  }));

  // Hardcoded filter options for type
  const typeOptions = ASSESSMENT_TYPE.map((type) => ({
    label: type.name,
    value: type.id.toString()
  }));

  return [
    {
      id: 'assessment_name',
      accessorKey: 'assessment_name',
      header: ({ column }: { column: Column<Assessment, unknown> }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => <AssessmentNameCell assessment={row.original} />,
      enableColumnFilter: false,
      enableSorting: true,
      meta: {
        label: 'Name'
      }
    },
    {
      id: 'assessment_status',
      accessorKey: 'assessment_status',
      header: ({ column }: { column: Column<Assessment, unknown> }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => {
        const statusId = row.getValue<number | string>('assessment_status');
        const StatusIcon = getStatusIcon(statusId);
        const statusName = getAssessmentStatusName(statusId);
        return (
          <Badge
            variant={getStatusVariant(statusId)}
            className='flex w-fit items-center gap-1'
          >
            <StatusIcon className='h-3 w-3' />
            {statusName}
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
      id: 'assessment_type',
      accessorKey: 'assessment_type',
      header: ({ column }: { column: Column<Assessment, unknown> }) => (
        <DataTableColumnHeader column={column} title='Type' />
      ),
      cell: ({ row }) => {
        const typeId = row.getValue<number>('assessment_type');
        const TypeIcon = getAssessmentTypeIcon(typeId);
        const typeName = getAssessmentTypeName(typeId);
        return (
          <Badge
            variant={'secondary'}
            className='flex w-fit items-center gap-1'
          >
            <TypeIcon className='text-muted-foreground h-4 w-4' />
            <span className='font-medium'>{typeName}</span>
          </Badge>
        );
      },
      enableSorting: false,
      enableColumnFilter: true,
      meta: {
        label: 'Type',
        variant: 'select',
        options: typeOptions
      }
    },

    {
      id: 'total_candidates',
      accessorFn: (row) => row.assessment_summary.total_candidates,
      header: ({ column }: { column: Column<Assessment, unknown> }) => (
        <DataTableColumnHeader column={column} title='Candidates' />
      ),
      cell: ({ row }) => {
        const summary = row.original.assessment_summary;
        return (
          <div className='flex items-center gap-2'>
            <Users className='text-muted-foreground h-4 w-4' />
            <div className='flex flex-col'>
              <span className='font-medium'>{summary.total_candidates}</span>
            </div>
          </div>
        );
      },
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Candidates'
      }
    },
    {
      id: 'assessment_start_time',
      accessorKey: 'assessment_start_time',
      header: ({ column }: { column: Column<Assessment, unknown> }) => (
        <DataTableColumnHeader column={column} title='Start Date' />
      ),
      cell: ({ row }) => {
        const startTime = row.getValue<string>('assessment_start_time');
        return (
          <div className='flex items-center gap-2'>
            <Calendar className='text-muted-foreground h-4 w-4' />
            <div className='flex flex-col'>
              <span className='text-sm font-medium'>
                {formatDate(startTime)}
              </span>
              <span className='text-muted-foreground text-xs'>
                {new Date(startTime).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
          </div>
        );
      },
      enableSorting: false,

      enableColumnFilter: true,
      meta: {
        label: 'Start Date',
        variant: 'dateRange'
      }
    },

    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => <CellAction data={row.original} />,
      enableSorting: false,
      enableColumnFilter: false
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createAssessmentColumns();
