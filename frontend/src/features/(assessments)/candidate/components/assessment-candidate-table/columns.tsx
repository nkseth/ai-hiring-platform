'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Users,
  MoreVertical,
  Trash2,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { CandidateDetailsDialog } from '../candidate-details-dialog';

interface Candidate {
  id: number;
  username: string;
  email: string;
  time_taken: string | null;
  percentage: number | null;
  is_any_submitted: boolean;
  status: number;
  warning_count: number;
  score: string;
  result_status: number;
  candidate_id: number;
  assessment_id: number;
}

interface CandidateDetails {
  username: string;
  email: string;
  date_joined: string;
  mobile_number: string;
  assessment_name: string;
  candidate_start_time: string | null;
  candidate_end_time: string | null;
  result_status: number;
  total_questions: number;
  attempted_questions: number;
  not_attempted_questions: number;
  warning_count: number;
  score: string;
  percentage: number;
  is_proctored: boolean;
  profile_image: string;
}

// Mock candidate details - replace with actual API call
export const mockCandidateDetails: CandidateDetails = {
  username: 'jane.doe@example.com',
  email: 'jane.doe@example.com',
  date_joined: '2024-05-19T23:43:19.085288',
  mobile_number: '',
  assessment_name: 'MCQ-sample-08-07-2024',
  candidate_start_time: '2024-07-08T23:21:56.529705',
  candidate_end_time: null,
  result_status: 3,
  total_questions: 5,
  attempted_questions: 5,
  not_attempted_questions: 0,
  warning_count: 0,
  score: '5.00',
  percentage: 100,
  is_proctored: false,
  profile_image:
    'https://example.com/avatar.jpg'
};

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

function CandidateActionCell({ candidate }: { candidate: Candidate }) {
  const handleDelete = async () => {
    if (
      !confirm(
        `Are you sure you want to delete candidate "${candidate.username}"?`
      )
    ) {
      return;
    }

    try {
      // TODO: Implement delete candidate API call
      toast.success(`Candidate "${candidate.username}" deleted successfully`);
    } catch (error) {
      toast.error('Failed to delete candidate');
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' className='h-8 w-8 p-0'>
          <span className='sr-only'>Open menu</span>
          <MoreVertical className='h-4 w-4' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuItem
          onClick={handleDelete}
          className='text-destructive focus:text-destructive'
        >
          <Trash2 className='mr-2 h-4 w-4' />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const createCandidateColumns = (
  data: Candidate[] = []
): ColumnDef<Candidate>[] => {
  // Fixed filter options generation to prevent duplicates
  const statusOptions = createFilterOptions(
    data,
    (item) => item.result_status,
    (status) => {
      switch (status) {
        case 1:
          return 'Passed';
        case 2:
          return 'Failed';
        case 3:
          return 'Completed';
        case 4:
          return 'In Progress';
        case 5:
          return 'Not Started';
        default:
          return 'Unknown';
      }
    }
  );

  return [
    {
      accessorKey: 'username',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => <CandidateDetailsDialog candidate={row.original} />
    },
    {
      accessorKey: 'email',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Email' />
      ),
      cell: ({ row }) => {
        const email = row.getValue('email') as string;
        return <span className='text-muted-foreground'>{email}</span>;
      }
    },
    {
      accessorKey: 'score',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Score' />
      ),
      cell: ({ row }) => {
        const score = row.getValue('score') as string;
        return <span className='font-medium'>{score}</span>;
      }
    },
    {
      accessorKey: 'result_status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Result' />
      ),
      cell: ({ row }) => {
        const status = row.getValue('result_status') as number;
        const getResultStatusLabel = (status: number) => {
          switch (status) {
            case 1:
              return { label: 'Passed', variant: 'default' as const };
            case 2:
              return { label: 'Failed', variant: 'destructive' as const };
            case 3:
              return { label: 'Completed', variant: 'default' as const };
            case 4:
              return { label: 'In Progress', variant: 'outline' as const };
            case 5:
              return { label: 'Not Started', variant: 'secondary' as const };
            default:
              return { label: 'Unknown', variant: 'secondary' as const };
          }
        };
        const { label, variant } = getResultStatusLabel(status);
        return <Badge variant={variant}>{label}</Badge>;
      },
      enableColumnFilter: true,
      meta: {
        label: 'Result Status',
        variant: 'select',
        options: statusOptions
      }
    },
    {
      accessorKey: 'time_taken',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Time Taken' />
      ),
      cell: ({ row }) => {
        const timeTaken = row.getValue('time_taken') as string | null;
        return (
          <div className='flex items-center gap-1'>
            <Clock className='text-muted-foreground h-4 w-4' />
            <span className='text-sm'>
              {timeTaken + ' minutes' || 'Not started'}
            </span>
          </div>
        );
      }
    },
    {
      accessorKey: 'warning_count',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Tab Changed' />
      ),
      cell: ({ row }) => {
        const warningCount = row.getValue('warning_count') as number;
        return (
          <div className='flex items-center gap-1'>
            {warningCount > 0 && (
              <AlertTriangle className='h-4 w-4 text-yellow-500' />
            )}
            <span
              className={`font-medium ${warningCount > 0 ? 'text-yellow-600' : 'text-muted-foreground'}`}
            >
              {warningCount}
            </span>
          </div>
        );
      }
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => <CandidateActionCell candidate={row.original} />
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createCandidateColumns();
