'use client';

import * as React from 'react';
import { MixerHorizontalIcon, Cross2Icon } from '@radix-ui/react-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CandidateFilterDialog } from '@/features/candidates/components/candidates-table/candidate-filter-dialog';
import { DataTableViewOptions } from './data-table-view-options';
import { DataTableGlobalSearch } from './data-table-global-search';
import type { Table } from '@tanstack/react-table';
import type { PostDataTableFilters } from '@/hooks/use-post-data-table';
import { cn } from '@/lib/utils';

interface PostTableToolbarProps<TData> extends React.ComponentProps<'div'> {
  table: Table<TData>;
  filters: PostDataTableFilters;
  updateFilters: (updates: Partial<PostDataTableFilters>, immediate?: boolean) => void;
  resetFilters: () => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  enableViewOptions?: boolean;
  children?: React.ReactNode;
  jobId?: string;
}

export function PostTableToolbar<TData>({
  table,
  filters,
  updateFilters,
  resetFilters,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  enableViewOptions = true,
  children,
  className,
  jobId,
  ...props
}: PostTableToolbarProps<TData>) {
  const [showAdvancedFilters, setShowAdvancedFilters] = React.useState(false);

  // Count active filters
  const activeFiltersCount =
    (filters.riskStatus ? 1 : 0) +
    (filters.overallScore !== undefined && filters.overallScore !== null ? 1 : 0) +
    (filters.appliedDateFrom || filters.appliedDateTo ? 1 : 0) +
    (filters.stageFilters?.length || 0) +
    (filters.questionnaireFilters?.length || 0);

  const isFiltered = activeFiltersCount > 0 || searchValue;

  // Create filter change handler that updates the filters state
  const handleFiltersChange = (newFilters: PostDataTableFilters) => {
    updateFilters(newFilters, true);
  };

  const onReset = React.useCallback(() => {
    resetFilters();
    onSearchChange('');
  }, [resetFilters, onSearchChange]);

  return (
    <div
      role='toolbar'
      aria-orientation='horizontal'
      className={cn(
        'flex w-full items-start justify-between gap-2 p-1',
        className
      )}
      {...props}
    >
      {/* Left side - Global Search and Filters */}
      <div className='flex flex-1 flex-wrap items-center gap-2'>
        {/* Global Search */}
        {onSearchChange && (
          <DataTableGlobalSearch
            value={searchValue}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
          />
        )}

        {/* Advanced Filter Button */}
        <Button
          variant='outline'
          size='sm'
          className='h-8 border-dashed'
          onClick={() => setShowAdvancedFilters(true)}
        >
          <MixerHorizontalIcon className='mr-2 h-4 w-4' />
          Filters
          {activeFiltersCount > 0 && (
            <Badge
              variant='secondary'
              className='ml-2 h-5 rounded-sm px-1 font-normal'
            >
              {activeFiltersCount}
            </Badge>
          )}
        </Button>
        <CandidateFilterDialog
          filters={filters}
          onFiltersChange={handleFiltersChange}
          open={showAdvancedFilters}
          onOpenChange={setShowAdvancedFilters}
          onResetAll={onReset}
          jobId={jobId}
        />

        {/* Reset Button */}
        {isFiltered && (
          <Button
            aria-label='Reset filters'
            variant='outline'
            size='sm'
            className='border-dashed bg-transparent'
            onClick={onReset}
          >
            <Cross2Icon />
            Reset
          </Button>
        )}
      </div>

      {/* Right side - View Options and Custom Actions */}
      <div className='flex items-center gap-2'>
        {children}
        {enableViewOptions && <DataTableViewOptions table={table} />}
      </div>
    </div>
  );
}
