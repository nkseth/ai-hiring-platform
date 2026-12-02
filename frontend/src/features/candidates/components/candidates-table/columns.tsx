'use client';

import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Candidate } from '@/types/candidate';
import { HiringStageType } from '@/types/hiring-flow';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { Calendar } from 'lucide-react';
import { memo } from 'react';
import { CandidateScore } from '../candidate-score';
import { StageStepper } from '../hiring-stages/stage-stepper';
import { CellAction } from './cell-action';
import { CandidateInfoCell, DateInfoCell } from './cells';

// Hiring stage filter options
const HIRING_STAGE_OPTIONS = [
  { label: 'Sourcing', value: HiringStageType.SOURCING },
  { label: 'Screening', value: HiringStageType.SCREENING },
  { label: 'Assessment', value: HiringStageType.ASSESSMENT },
  { label: 'Interview', value: HiringStageType.INTERVIEW },
  { label: 'Offer', value: HiringStageType.OFFER },
  { label: 'Hiring', value: HiringStageType.HIRING }
];

// Memoized components to prevent unnecessary re-renders
const MemoizedCandidateInfoCell = memo(CandidateInfoCell);
const MemoizedCandidateScore = memo(CandidateScore);
const MemoizedDateInfoCell = memo(DateInfoCell);
const MemoizedStageStepper = memo(StageStepper);
const MemoizedCellAction = memo(CellAction);

export const columns: ColumnDef<Candidate>[] = [
  {
    id: 'candidate',
    accessorFn: (row: Candidate) =>
      row.name ||
      (row.firstName && row.lastName
        ? `${row.firstName} ${row.lastName}`
        : row.firstName || row.lastName || ''),
    header: ({ column }: { column: Column<Candidate, unknown> }) => (
      <DataTableColumnHeader column={column} title='Candidate' />
    ),
    cell: ({ row }) => <MemoizedCandidateInfoCell candidate={row.original} />,
    enableSorting: false,
    enableColumnFilter: false,
    meta: {
      label: 'Candidate'
    },
    size: 320
  },
  {
    id: 'overAllScore',
    accessorKey: 'overAllScore',
    header: ({ column }: { column: Column<Candidate, unknown> }) => (
      <DataTableColumnHeader column={column} title='Overall Score' />
    ),
    cell: ({ row }) => (
      <div className=''>
        <MemoizedCandidateScore candidate={row.original} size='md' />
      </div>
    ),
    enableSorting: true,
    meta: {
      label: 'Overall Score'
    },
    size: 80
  },
  {
    id: 'appliedDate',
    accessorKey: 'appliedDate',
    header: ({ column }: { column: Column<Candidate, unknown> }) => (
      <DataTableColumnHeader column={column} title='Applied' />
    ),
    cell: ({ row }) => <MemoizedDateInfoCell date={row.original.createdAt} />,
    enableSorting: true,
    enableColumnFilter: true,
    enableHiding: true,
    meta: {
      variant: 'dateRange',
      label: 'Applied Date',
      icon: Calendar
    },
    size: 140
  },
  {
    id: 'hiringStage',
    accessorKey: 'currentStage',
    header: ({ column }: { column: Column<Candidate, unknown> }) => (
      <div className='pl-6'>
        <DataTableColumnHeader column={column} title='Hiring Stage' />
      </div>
    ),
    cell: ({ row }) => (
      <div className='pl-6'>
        <MemoizedStageStepper
          candidateId={String(row.original.id)}
          candidate={row.original}
          simplified={true}
        />
      </div>
    ),
    enableSorting: false,
    enableColumnFilter: true,
    meta: {
      label: 'Hiring Stage',
      variant: 'select',
      options: HIRING_STAGE_OPTIONS
    },
    size: 520
  },
  {
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => <MemoizedCellAction data={row.original} />,
    enableSorting: false,
    enableHiding: false,
    size: 120
  }
];
