'use client';

import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createJobColumns } from './columns';
import { DataTable } from '@/components/ui/table/data-table';
import { useJobFilters } from '@/hooks/use-job-filters';

interface JobTableParams<TData> {
  data: TData[];
  totalItems: number;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  filterOptions?: {
    jobCategoryOptions: { label: string; value: string }[];
    jobTypeOptions: { label: string; value: string }[];
    locationOptions: { label: string; value: string }[];
  };
}

export function JobTable<TData>({
  data,
  totalItems,
  loading = false,
  onRefresh,
  filterOptions
}: JobTableParams<TData>) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Get filter options from the store
  const {
    jobTypes: clientJobTypes,
    jobCategories: clientJobCategories,
    countries: clientCountries,
    isInitialized,
    isInitializing,
    hasHydrated,
    refreshFilters
  } = useJobFilters({
    autoInit: true,
    essential: ['jobTypes', 'jobCategories', 'countries']
  });

  // Use server-provided filter options if available, otherwise fall back to client store
  const jobTypes = filterOptions?.jobTypeOptions?.length ? filterOptions.jobTypeOptions : clientJobTypes;
  const jobCategories = filterOptions?.jobCategoryOptions?.length ? filterOptions.jobCategoryOptions : clientJobCategories;
  const countries = filterOptions?.locationOptions?.length ? filterOptions.locationOptions : clientCountries;

  // Calculate page count with safety checks
  const pageCount = useMemo(() => {
    const count = Math.ceil(Math.max(0, totalItems) / 10);
    return Math.max(1, count);
  }, [totalItems]);

  // Create columns with server-provided or API-sourced filter options
  // Use server data when available to prevent initial fallback on hard reload
  const columns = useMemo(() => {
    return createJobColumns({
      jobTypeOptions: jobTypes,
      jobCategoryOptions: jobCategories,
      locationOptions: countries
    }) as ColumnDef<TData>[];
  }, [jobTypes, jobCategories, countries]);

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount,
    shallow: false,
    debounceMs: 500,
    enableAdvancedFilter: false,
    sortingStrategy: 'simple',
    enableGlobalSearch: true
  });

  const handleRefresh = async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      try {
        await onRefresh();
        // Also refresh filters to ensure they're up to date
        await refreshFilters();
      } finally {
        setIsRefreshing(false);
      }
    } else {
      // Fallback to router refresh
      setIsRefreshing(true);
      try {
        await refreshFilters();
        router.refresh();
      } finally {
        setTimeout(() => setIsRefreshing(false), 1000);
      }
    }
  };

  // Action bar for bulk operations
  const actionBar = useMemo(() => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    if (selectedRows.length === 0) return null;

    return (
      <div className='flex items-center gap-2'>
        <span className='text-muted-foreground text-sm'>
          {selectedRows.length} row(s) selected
        </span>
      </div>
    );
  }, [table]);

  return (
    <DataTable table={table} actionBar={actionBar}>
      <DataTableToolbar
        table={table}
        globalSearch={globalSearch}
        onGlobalSearchChange={onGlobalSearchChange}
        enableGlobalSearch={true}
      >
        {/* Only show loading indicators if we don't have server-provided data and client isn't ready */}
        {!filterOptions && (isInitializing && !isInitialized) && (
          <div className='text-muted-foreground flex items-center text-sm mr-2'>
            <RefreshCw className='mr-1 h-3 w-3 animate-spin' />
            Loading filters...
          </div>
        )}
        {!filterOptions && (!hasHydrated || !isInitialized) && (
          <div className='text-muted-foreground flex items-center text-sm mr-2'>
            <RefreshCw className='mr-1 h-3 w-3 animate-spin' />
            Initializing...
          </div>
        )}
        <Button
          variant='outline'
          size='sm'
          onClick={handleRefresh}
          disabled={isRefreshing || loading}
          className='h-8'
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
