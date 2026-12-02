'use client';

import {
  type ColumnFiltersState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type TableOptions,
  type TableState,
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
import { useCandidateFilters, type CandidateFilters } from '@/hooks/use-candidate-filters';

const DEBOUNCE_MS = 300;
const THROTTLE_MS = 50;

interface UseCandidateDataTableProps<TData>
  extends Omit<
    TableOptions<TData>,
    | 'state'
    | 'pageCount'
    | 'getCoreRowModel'
    | 'manualFiltering'
    | 'manualPagination'
    | 'manualSorting'
  >,
  Required<Pick<TableOptions<TData>, 'pageCount'>> {
  jobId: string;
  totalItems: number;
  initialState?: Omit<Partial<TableState>, 'sorting'>;
  debounceMs?: number;
  throttleMs?: number;
  enableGlobalSearch?: boolean;
}

export function useCandidateDataTable<TData>(props: UseCandidateDataTableProps<TData>) {
  const {
    columns,
    totalItems,
    initialState,
    debounceMs = DEBOUNCE_MS,
    throttleMs = THROTTLE_MS,
    enableGlobalSearch = true,
    jobId,
    ...tableProps
  } = props;

  // Use candidate filters hook with localStorage
  const { filters, setFilters, resetFilters } = useCandidateFilters({
    jobId,
    initialFilters: {
      page: initialState?.pagination?.pageIndex ? initialState.pagination.pageIndex + 1 : 1,
      perPage: initialState?.pagination?.pageSize || 10
    }
  });

  // Calculate page count from total items and page size
  const pageCount = React.useMemo(() => {
    const perPage = filters.perPage || 10;
    return Math.ceil(totalItems / perPage);
  }, [totalItems, filters.perPage]);

  // Local state for UI-only features (no persistence)
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>(
    initialState?.rowSelection ?? {}
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>(initialState?.columnVisibility ?? {});

  // Pagination state derived from filters
  const pagination: PaginationState = React.useMemo(() => {
    return {
      pageIndex: Math.max(0, (filters.page || 1) - 1),
      pageSize: Math.max(1, filters.perPage || 10)
    };
  }, [filters.page, filters.perPage]);

  const onPaginationChange = React.useCallback(
    (updaterOrValue: Updater<PaginationState>) => {
      try {
        if (typeof updaterOrValue === 'function') {
          const newPagination = updaterOrValue(pagination);
          setFilters({
            page: Math.max(1, newPagination.pageIndex + 1),
            perPage: Math.max(1, newPagination.pageSize)
          });
        } else {
          setFilters({
            page: Math.max(1, updaterOrValue.pageIndex + 1),
            perPage: Math.max(1, updaterOrValue.pageSize)
          });
        }
      } catch {
        // Ignore pagination update errors
      }
    },
    [pagination, setFilters]
  );

  // Sorting state derived from filters
  const sorting: SortingState = React.useMemo(() => {
    if (filters.sortBy) {
      return [{ id: filters.sortBy, desc: filters.sortOrder === 'desc' }];
    }
    return [];
  }, [filters.sortBy, filters.sortOrder]);

  const onSortingChange = React.useCallback(
    (updaterOrValue: Updater<SortingState>) => {
      try {
        const newSorting =
          typeof updaterOrValue === 'function'
            ? updaterOrValue(sorting)
            : updaterOrValue;

        if (newSorting.length > 0) {
          const firstSort = newSorting[0];
          if (firstSort) {
            setFilters({
              sortBy: firstSort.id,
              sortOrder: firstSort.desc ? 'desc' : 'asc'
            });
          }
        } else {
          setFilters({
            sortBy: 'createdAt',
            sortOrder: 'desc'
          });
        }
      } catch {
        // Ignore sorting update errors
      }
    },
    [sorting, setFilters]
  );

  // Advanced filter search handler with debouncing for API calls
  const debouncedSetGlobalSearch = useDebouncedCallback((value: string) => {
    try {
      setFilters({ search: value || undefined, page: 1 });
    } catch {
      // Ignore search update errors
    }
  }, debounceMs);

  const handleGlobalSearchChange = React.useCallback(
    (value: string) => {
      debouncedSetGlobalSearch(value);
    },
    [debouncedSetGlobalSearch]
  );

  // Filter handling
  const initialColumnFilters: ColumnFiltersState = React.useMemo(() => {
    const columnFilters: ColumnFiltersState = [];

    if (filters.stageStatus) {
      columnFilters.push({ id: 'stageStatus', value: [filters.stageStatus] });
    }
    if (filters.riskStatus) {
      columnFilters.push({ id: 'riskStatus', value: [filters.riskStatus] });
    }
    if (filters.hiringStage) {
      columnFilters.push({ id: 'hiringStage', value: [filters.hiringStage] });
    }
    if (filters.appliedDate) {
      // Parse appliedDate range if it contains a comma (timestamp range)
      const timestamps = filters.appliedDate.split(',').filter(Boolean);
      if (timestamps.length > 0) {
        columnFilters.push({ id: 'appliedDate', value: timestamps });
      }
    } else if (filters.appliedDateFrom || filters.appliedDateTo) {
      // Handle separate from/to timestamps
      const timestamps = [filters.appliedDateFrom, filters.appliedDateTo].filter(Boolean);
      if (timestamps.length > 0) {
        columnFilters.push({ id: 'appliedDate', value: timestamps });
      }
    }

    return columnFilters;
  }, [filters]);

  const [columnFilters, setColumnFilters] =
    React.useState<ColumnFiltersState>(initialColumnFilters);

  const onColumnFiltersChange = React.useCallback(
    (updaterOrValue: Updater<ColumnFiltersState>) => {
      try {
        setColumnFilters((prev) => {
          const next =
            typeof updaterOrValue === 'function'
              ? updaterOrValue(prev)
              : updaterOrValue;

          // Map column filters back to candidate filters
          const filterUpdates: Partial<CandidateFilters> = { page: 1 };

          next.forEach((filter) => {
            switch (filter.id) {
              case 'stageStatus':
              case 'riskStatus':
              case 'hiringStage': {
                // Handle select filters - extract first value from array
                const value = Array.isArray(filter.value) ? filter.value[0] : filter.value;
                if (filter.id === 'stageStatus') {
                  filterUpdates.stageStatus = value as string;
                } else if (filter.id === 'riskStatus') {
                  filterUpdates.riskStatus = value as string;
                } else if (filter.id === 'hiringStage') {
                  filterUpdates.hiringStage = value as string;
                }
                break;
              }
              case 'appliedDate': {
                // Handle date range filter - convert timestamps array to comma-separated string
                if (Array.isArray(filter.value)) {
                  const timestamps = filter.value.filter(Boolean);
                  if (timestamps.length > 0) {
                    filterUpdates.appliedDate = timestamps.join(',');
                    filterUpdates.appliedDateFrom = timestamps[0] as string;
                    filterUpdates.appliedDateTo = timestamps[1] as string;
                  }
                }
                break;
              }
            }
          });

          // Clear filters that were removed
          const removedFilters = prev.filter(
            (prevFilter) => !next.some((filter) => filter.id === prevFilter.id)
          );
          removedFilters.forEach((filter) => {
            switch (filter.id) {
              case 'stageStatus':
                filterUpdates.stageStatus = undefined;
                break;
              case 'riskStatus':
                filterUpdates.riskStatus = undefined;
                break;
              case 'hiringStage':
                filterUpdates.hiringStage = undefined;
                break;
              case 'appliedDate':
                filterUpdates.appliedDate = undefined;
                filterUpdates.appliedDateFrom = undefined;
                filterUpdates.appliedDateTo = undefined;
                break;
            }
          });

          setFilters(filterUpdates);
          return next;
        });
      } catch {
        // Ignore filter update errors
      }
    },
    [setFilters]
  );

  const table = useReactTable({
    ...tableProps,
    columns,
    initialState,
    pageCount,
    state: {
      pagination,
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters
    },
    defaultColumn: {
      ...tableProps.defaultColumn,
      enableColumnFilter: false
    },
    enableRowSelection: true,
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
    debounceMs,
    throttleMs,
    globalSearch: filters.search ?? '',
    onGlobalSearchChange: enableGlobalSearch
      ? handleGlobalSearchChange
      : undefined,
    filters,
    setFilters,
    resetFilters
  };
}
