'use client';

import { Badge } from '@/components/ui/badge';

import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';

import type { ColumnDef } from '@tanstack/react-table';

import { QuestionDetailsDialog } from '../question-detail-cell';
import { Globe, Lock } from 'lucide-react';

export interface Question {
  question_id: number;
  question_name: string;
  question_description: string;
  score: number;
  level: number;
  question_type: number;
  category: Array<{
    category_id: number;
    category_name: string;
  }>;
  sub_category: Array<{
    sub_category_id: number;
    sub_category_name: string;
    question_category: number[];
  }>;
  is_public: boolean;
  stimulus: string | null;
  is_in_assessment: boolean;
  extra_data: {
    input_description: string;
    output_description: string;
    constraints: string;
    sample_test_cases: Array<{
      test_case_id: number;
      deleted: boolean | null;
      is_sample: boolean;
      input: string;
      output: string;
      explanation: string;
      created_at: string; // ISO date string
      updated_at: string; // ISO date string
    }>;
  };
  created_by: number;
  use_count: number;
  latest_assessment_id: number;
  latest_assessment_date: string; // ISO date string
  is_ai_generated: boolean;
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

export const createQuestionColumns = (
  data: Question[] = []
): ColumnDef<Question>[] => {
  // Fixed filter options generation to prevent duplicates
  const difficultyOptions = createFilterOptions(
    data,
    (item) => item.level,
    (level) => {
      switch (level) {
        case 1:
          return 'Easy';
        case 2:
          return 'Medium';
        case 3:
          return 'Hard';
        default:
          return 'Unknown';
      }
    }
  );

  const typeOptions = createFilterOptions(
    data,
    (item) => item.question_type,
    (type) => {
      switch (type) {
        case 1:
          return 'Coding';
        case 2:
          return 'MCQ';
        case 3:
          return 'Grouped';
        default:
          return 'Unknown';
      }
    }
  );

  const visibilityOptions = createFilterOptions(
    data,
    (item) => item.is_public,
    (isPublic) => (isPublic ? 'Public' : 'Private')
  );

  return [
    // {
    //   accessorKey: 'question_name',
    //   header: ({ column }) => (
    //     <DataTableColumnHeader column={column} title='Question Name' />
    //   ),
    //   cell: ({ row }) => <QuestionDetailsDialog question={row.original} />
    // },
    {
      accessorKey: 'level',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Difficulty' />
      ),
      cell: ({ row }) => {
        const level = row.getValue('level') as number;
        const getDifficultyLabel = (level: number) => {
          switch (level) {
            case 1:
              return { label: 'Easy', variant: 'secondary' as const };
            case 2:
              return { label: 'Medium', variant: 'outline' as const };
            case 3:
              return { label: 'Hard', variant: 'destructive' as const };
            default:
              return { label: 'Unknown', variant: 'secondary' as const };
          }
        };
        const { label, variant } = getDifficultyLabel(level);
        return <Badge variant={variant}>{label}</Badge>;
      },
      enableColumnFilter: true,
      meta: {
        label: 'Difficulty',
        variant: 'select',
        options: difficultyOptions
      }
    },
    {
      accessorKey: 'question_type',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Type' />
      ),
      cell: ({ row }) => {
        const type = row.getValue('question_type') as number;
        const getTypeLabel = (type: number) => {
          switch (type) {
            case 1:
              return 'Coding';
            case 2:
              return 'MCQ';
          }
        };
        return <Badge variant='outline'>{getTypeLabel(type)}</Badge>;
      },
      enableColumnFilter: true,
      meta: {
        label: 'Type',
        variant: 'select',
        options: typeOptions
      }
    },
    {
      accessorKey: 'category',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Category' />
      ),
      cell: ({ row }) => {
        return (
          <div className='flex flex-wrap gap-1'>
            <Badge variant='outline' className='text-xs'>
              Coding
            </Badge>
          </div>
        );
      },
      enableColumnFilter: true
    },
    {
      accessorKey: 'is_public',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Visibility' />
      ),
      cell: ({ row }) => {
        const isPublic = row.getValue('is_public') as boolean;
        return (
          <Badge
            variant={isPublic ? 'default' : 'secondary'}
            className='flex w-fit items-center gap-1'
          >
            {isPublic ? (
              <Globe className='h-3 w-3' />
            ) : (
              <Lock className='h-3 w-3' />
            )}
            {isPublic ? 'Public' : 'Private'}
          </Badge>
        );
      },
      enableColumnFilter: true,
      meta: {
        label: 'Visibility',
        variant: 'select',
        options: visibilityOptions
      }
    },
    {
      accessorKey: 'score',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Score' />
      ),
      cell: ({ row }) => {
        const score = row.getValue('score') as number;
        return <span className='font-medium'>{score}</span>;
      }
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createQuestionColumns();
