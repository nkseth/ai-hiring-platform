'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import { Lock, Globe } from 'lucide-react';
import { QuestionDetailsDialog } from '@/features/(assessments)/question/components/question-detail-cell';
import { CellAction } from './action-cell';
import { Question } from '@/types/assessment';

// Static filter options
export const DIFFICULTY_LEVEL = [
  { id: 1, name: 'Easy' },
  { id: 2, name: 'Medium' },
  { id: 3, name: 'Hard' }
];

export const QUESTION_TYPE = [
  { id: 1, name: 'Coding' },
  { id: 2, name: 'MCQ' },
  { id: 4, name: 'Assignment' }
];

export const VISIBILITY_OPTIONS = [
  { id: true, name: 'Public' },
  { id: false, name: 'Private' }
];

// Helper function to get difficulty label and variant
const getDifficultyConfig = (level: number) => {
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

// Helper function to get question type label
const getQuestionTypeLabel = (type: number) => {
  switch (type) {
    case 1:
      return 'Coding';
    case 2:
      return 'MCQ';
    case 4:
      return 'Assignment';
    default:
      return 'Unknown';
  }
};

// Helper function to get question type badge variant
const getQuestionTypeBadgeVariant = (type: number) => {
  switch (type) {
    case 1:
      return 'default' as const; // Coding
    case 2:
      return 'outline' as const; // MCQ
    case 4:
      return 'secondary' as const; // Assignment
    default:
      return 'outline' as const;
  }
};

export const createAllQuestionColumns = (
  data: Question[] = []
): ColumnDef<Question>[] => {
  // Convert static options to filter format with count
  const difficultyFilterOptions = DIFFICULTY_LEVEL.map((level) => ({
    label: level.name,
    value: level.id.toString()
  }));

  const typeFilterOptions = QUESTION_TYPE.map((type) => ({
    label: type.name,
    value: type.id.toString()
  }));

  const visibilityFilterOptions = VISIBILITY_OPTIONS.map((option) => ({
    label: option.name,
    value: option.id.toString()
  }));

  // Generate category options from actual data
  const categoryFilterOptions = createFilterOptions(data, (item) => {
    if (Array.isArray(item.category) && item.category.length > 0) {
      if (
        typeof item.category[0] === 'object' &&
        item.category[0]?.category_name
      ) {
        return item.category[0].category_name;
      } else if (typeof item.category[0] === 'number') {
        return `Category ${item.category[0]}`;
      } else if (typeof item.category[0] === 'string') {
        return item.category[0];
      }
    } else if (typeof item.category === 'string') {
      return item.category;
    }
    return 'No Category';
  });

  // Helper function for filter options
  function createFilterOptions<T>(
    data: T[],
    accessor: (item: T) => any,
    labelFormatter?: (value: any) => string
  ) {
    const values = data.map(accessor).filter(Boolean);

    const uniqueValues = Array.from(new Set(values));

    return uniqueValues.map((value) => ({
      label: labelFormatter ? labelFormatter(value) : String(value),
      value: String(value)
    }));
  }

  return [
    {
      id: 'question_name',
      accessorKey: 'question_name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Question Name' />
      ),
      cell: ({ row }) => <QuestionDetailsDialog question={row.original} />,
      enableColumnFilter: false,
      enableSorting: false,
      meta: {
        label: 'Question Name'
      }
    },
    {
      id: 'level',
      accessorKey: 'level',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Difficulty' />
      ),
      cell: ({ row }) => {
        const level = row.getValue('level') as number;
        const { label, variant } = getDifficultyConfig(level);
        return <Badge variant={variant}>{label}</Badge>;
      },
      enableSorting: false,
      enableColumnFilter: true,
      filterFn: (row, id, value) => {
        const rowValue = row.getValue(id) as number;
        return value.includes(rowValue.toString());
      },
      meta: {
        label: 'Difficulty',
        variant: 'select',
        options: difficultyFilterOptions
      }
    },
    {
      id: 'question_type',
      accessorKey: 'question_type',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Type' />
      ),
      cell: ({ row }) => {
        const type = row.getValue('question_type') as number;
        const label = getQuestionTypeLabel(type);
        const variant = getQuestionTypeBadgeVariant(type);
        return <Badge variant={variant}>{label}</Badge>;
      },
      enableColumnFilter: true,
      enableSorting: false,
      filterFn: (row, id, value) => {
        const rowValue = row.getValue(id) as number;
        return value.includes(rowValue.toString());
      },
      meta: {
        label: 'Type',
        variant: 'select',
        options: typeFilterOptions
      }
    },
    {
      id: 'is_public',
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
       enableSorting: false,
      enableColumnFilter: true,
      filterFn: (row, id, value) => {
        const rowValue = row.getValue(id) as boolean;
        return value.includes(rowValue.toString());
      },
      meta: {
        label: 'Visibility',
        variant: 'select',
        options: visibilityFilterOptions
      }
    },
    {
      id: 'score',
      accessorKey: 'score',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Score' />
      ),
      cell: ({ row }) => {
        const score = row.getValue('score') as number;
        return <span className='font-medium'>{score}</span>;
      },
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Score'
      }
    },
    {
      id: 'use_count',
      accessorKey: 'use_count',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Usage' />
      ),
      cell: ({ row }) => {
        const useCount = row.getValue('use_count') as number;
        return (
          <Badge variant='outline' className='font-mono'>
            {useCount || 0} uses
          </Badge>
        );
      },
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Usage'
      }
    },
    {
      id: 'actions',
      cell: ({ row }) => <CellAction data={row.original} />,
      enableSorting: false,
      enableColumnFilter: false
    }
  ];
};

// Export the columns function for backward compatibility
export const columns = createAllQuestionColumns();
