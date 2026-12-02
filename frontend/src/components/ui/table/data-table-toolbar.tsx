'use client';

import type { Table } from '@tanstack/react-table';
import * as React from 'react';

import { DataTableViewOptions } from '@/components/ui/table/data-table-view-options';
import { DataTableGlobalSearch } from '@/components/ui/table/data-table-global-search';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Cross2Icon, MixerHorizontalIcon } from '@radix-ui/react-icons';
import { DataTableToolbarFilter } from './data-table-toolbar-filter';
import { AdvancedFilterDialog } from './advanced-filter-dialog';

interface DataTableToolbarProps<TData> extends React.ComponentProps<'div'> {
  table: Table<TData>;
  globalSearch?: string;
  onGlobalSearchChange?: (value: string) => void;
  enableGlobalSearch?: boolean;
  enableAdvancedFilter?: boolean;
}

export function DataTableToolbar<TData>({
  table,
  globalSearch = '',
  onGlobalSearchChange,
  enableGlobalSearch = true,
  enableAdvancedFilter = false,
  children,
  className,
  ...props
}: DataTableToolbarProps<TData>) {
  const isFiltered = table.getState().columnFilters.length > 0 || globalSearch;
  const [showAdvancedFilters, setShowAdvancedFilters] = React.useState(false);

  const columns = React.useMemo(
    () => table.getAllColumns().filter((column) => column.getCanFilter()),
    [table]
  );

  const onReset = React.useCallback(() => {
    table.resetColumnFilters();
    onGlobalSearchChange?.('');
  }, [table, onGlobalSearchChange]);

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
        {enableGlobalSearch && onGlobalSearchChange && (
          <DataTableGlobalSearch
            value={globalSearch}
            onChange={onGlobalSearchChange}
          />
        )}

        {/* Advanced Filter Button */}
        {enableAdvancedFilter && (
          <>
            <Button
              variant='outline'
              size='sm'
              className='h-8 border-dashed'
              onClick={() => setShowAdvancedFilters(true)}
            >
              <MixerHorizontalIcon className='mr-2 h-4 w-4' />
              Filters
            </Button>
            <AdvancedFilterDialog
              table={table}
              open={showAdvancedFilters}
              onOpenChange={setShowAdvancedFilters}
              globalSearch={globalSearch}
              onGlobalSearchChange={onGlobalSearchChange}
            />
          </>
        )}

        {/* Column Filters (Inline) - Only show if advanced filter is disabled */}
        {!enableAdvancedFilter &&
          columns.map((column) => (
            <DataTableToolbarFilter key={column.id} column={column} />
          ))}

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
        <DataTableViewOptions table={table} />
      </div>
    </div>
  );
}

