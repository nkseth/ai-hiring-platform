'use client';

import {
  type ColumnFiltersState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type TableOptions,
  type Updater,
  type VisibilityState,
  getCoreRowModel,
  getFacetedMinMaxValues,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from '@tanstack/react-table';
import * as React from 'react';

import { useDebouncedCallback } from '@/hooks/use-debounced-callback';

const DEBOUNCE_MS = 300;

export interface PostDataTableFilters {
  page: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  // Global filters
  riskStatus?: string;
  overallScore?: number;
  appliedDateFrom?: string;
  appliedDateTo?: string;
  // Advanced filters
  stageFilters?: Array<{
    hiringStage: string;
    status: string;
    minStageScore?: number;
  }>;
  questionnaireFilters?: Array<{
    questionId: number;
    expectedAnswer: string | string[];
  }>;
  [key: string]: any;
}

interface UsePostDataTableProps<TData>
  extends Omit<
    TableOptions<TData>,
    | 'state'
    | 'pageCount'
    | 'getCoreRowModel'
    | 'manualFiltering'
    | 'manualPagination'
    | 'manualSorting'
  > {
  pageCount: number;
  defaultFilters?: Partial<PostDataTableFilters>;
  onFiltersChange?: (filters: PostDataTableFilters) => void;
  debounceMs?: number;
}

export function usePostDataTable<TData>(props: UsePostDataTableProps<TData>) {
  const {
    columns,
    pageCount = -1,
    defaultFilters = {},
    onFiltersChange,
    debounceMs = DEBOUNCE_MS,
    ...tableProps
  } = props;

  // Initialize filters state
  const [filters, setFilters] = React.useState<PostDataTableFilters>({
    page: defaultFilters.page ?? 1,
    pageSize: defaultFilters.pageSize ?? 10,
    search: defaultFilters.search ?? '',
    sortBy: defaultFilters.sortBy,
    sortOrder: defaultFilters.sortOrder ?? 'desc',
    ...defaultFilters
  });

  // Local state for UI-only features
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});

  // Debounced filter change callback
  const debouncedOnFiltersChange = useDebouncedCallback(
    (newFilters: PostDataTableFilters) => {
      onFiltersChange?.(newFilters);
    },
    debounceMs
  );

  // Update filters and trigger callback
  const updateFilters = React.useCallback(
    (updates: Partial<PostDataTableFilters>, immediate = false) => {
      setFilters((prev) => {
        const newFilters = { ...prev, ...updates };
        
        // Reset to page 1 if filters changed (except page change itself)
        if (Object.keys(updates).some(key => key !== 'page' && key !== 'pageSize')) {
          newFilters.page = 1;
        }

        if (immediate) {
          onFiltersChange?.(newFilters);
        } else {
          debouncedOnFiltersChange(newFilters);
        }
        
        return newFilters;
      });
    },
    [onFiltersChange, debouncedOnFiltersChange]
  );

  // Pagination state
  const pagination: PaginationState = React.useMemo(() => {
    return {
      pageIndex: Math.max(0, filters.page - 1),
      pageSize: Math.max(1, filters.pageSize)
    };
  }, [filters.page, filters.pageSize]);

  const onPaginationChange = React.useCallback(
    (updaterOrValue: Updater<PaginationState>) => {
      const newPagination =
        typeof updaterOrValue === 'function'
          ? updaterOrValue(pagination)
          : updaterOrValue;

      updateFilters(
        {
          page: Math.max(1, newPagination.pageIndex + 1),
          pageSize: Math.max(1, newPagination.pageSize)
        },
        true // Immediate for pagination
      );
    },
    [pagination, updateFilters]
  );

  // Sorting state
  const sorting: SortingState = React.useMemo(() => {
    if (filters.sortBy) {
      return [{ id: filters.sortBy, desc: filters.sortOrder === 'desc' }];
    }
    return [];
  }, [filters.sortBy, filters.sortOrder]);

  const onSortingChange = React.useCallback(
    (updaterOrValue: Updater<SortingState>) => {
      const newSorting =
        typeof updaterOrValue === 'function'
          ? updaterOrValue(sorting)
          : updaterOrValue;

      if (newSorting.length > 0) {
        const firstSort = newSorting[0];
        if (firstSort) {
          updateFilters(
            {
              sortBy: firstSort.id,
              sortOrder: firstSort.desc ? 'desc' : 'asc'
            },
            true
          );
        }
      } else {
        updateFilters({ sortBy: undefined, sortOrder: 'desc' }, true);
      }
    },
    [sorting, updateFilters]
  );

  // Global search handler
  const handleSearchChange = React.useCallback(
    (value: string) => {
      updateFilters({ search: value || undefined });
    },
    [updateFilters]
  );

  // Column filters (for dialog filters)
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);

  const onColumnFiltersChange = React.useCallback(
    (updaterOrValue: Updater<ColumnFiltersState>) => {
      setColumnFilters((prev: ColumnFiltersState) => {
        const next =
          typeof updaterOrValue === 'function'
            ? updaterOrValue(prev)
            : updaterOrValue;

        // Convert column filters to filter object
        const filterUpdates: Record<string, any> = {};
        
        next.forEach((filter: { id: string; value: any }) => {
          filterUpdates[filter.id] = filter.value;
        });

        // Remove filters that were cleared
        prev.forEach((prevFilter: { id: string; value: any }) => {
          if (!next.some((f: { id: string }) => f.id === prevFilter.id)) {
            filterUpdates[prevFilter.id] = undefined;
          }
        });

        updateFilters(filterUpdates, true);

        return next;
      });
    },
    [updateFilters]
  );

  // Reset filters
  const resetFilters = React.useCallback(() => {
    setFilters({
      page: 1,
      pageSize: defaultFilters.pageSize ?? 10,
      search: '',
      sortBy: defaultFilters.sortBy,
      sortOrder: defaultFilters.sortOrder ?? 'desc'
    });
    setColumnFilters([]);
    onFiltersChange?.({
      page: 1,
      pageSize: defaultFilters.pageSize ?? 10,
      search: '',
      sortBy: defaultFilters.sortBy,
      sortOrder: defaultFilters.sortOrder ?? 'desc'
    });
  }, [defaultFilters, onFiltersChange]);

  const table = useReactTable({
    ...tableProps,
    columns,
    pageCount,
    state: {
      pagination,
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      globalFilter: filters.search ?? ''
    },
    enableRowSelection: true,
    enableGlobalFilter: true,
    onRowSelectionChange: setRowSelection,
    onPaginationChange,
    onSortingChange,
    onColumnFiltersChange,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFacetedMinMaxValues: getFacetedMinMaxValues(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true
  });

  return {
    table,
    filters,
    updateFilters,
    resetFilters,
    searchValue: filters.search ?? '',
    onSearchChange: handleSearchChange
  };
}
