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
import {
  type Parser,
  type UseQueryStateOptions,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  useQueryState,
  useQueryStates
} from 'nuqs';
import * as React from 'react';

import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import type { ExtendedColumnSort } from '@/types/data-table';

const PAGE_KEY = 'page';
const PER_PAGE_KEY = 'perPage';
const SORT_KEY = 'sort';
const SORT_BY_KEY = 'sortBy';
const SORT_ORDER_KEY = 'sortOrder';
const GLOBAL_SEARCH_KEY = 'search';
const ARRAY_SEPARATOR = ',';
const DEBOUNCE_MS = 300;
const THROTTLE_MS = 50;

interface UseDataTableProps<TData>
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
  initialState?: Omit<Partial<TableState>, 'sorting'> & {
    sorting?: ExtendedColumnSort<TData>[];
  };
  history?: 'push' | 'replace';
  debounceMs?: number;
  throttleMs?: number;
  clearOnDefault?: boolean;
  enableAdvancedFilter?: boolean;
  scroll?: boolean;
  shallow?: boolean;
  startTransition?: React.TransitionStartFunction;
  sortingStrategy?: 'complex' | 'simple';
  pageSizeKey?: string;
  tableId?: string;
  enableGlobalSearch?: boolean;
}

export function useDataTable<TData>(props: UseDataTableProps<TData>) {
  const {
    columns,
    pageCount = -1,
    initialState,
    history = 'replace',
    debounceMs = DEBOUNCE_MS,
    throttleMs = THROTTLE_MS,
    clearOnDefault = false,
    enableAdvancedFilter = false,
    scroll = false,
    shallow = true,
    startTransition,
    sortingStrategy = 'simple',
    pageSizeKey = PER_PAGE_KEY,
    tableId = 'default-table',
    enableGlobalSearch = true,
    ...tableProps
  } = props;

  const queryStateOptions = React.useMemo<
    Omit<UseQueryStateOptions<string>, 'parse'>
  >(
    () => ({
      history,
      scroll,
      shallow,
      throttleMs,
      debounceMs,
      clearOnDefault,
      startTransition
    }),
    [
      history,
      scroll,
      shallow,
      throttleMs,
      debounceMs,
      clearOnDefault,
      startTransition
    ]
  );

  // Local state for UI-only features (no persistence)
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>(
    initialState?.rowSelection ?? {}
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>(initialState?.columnVisibility ?? {});

  // URL state for pagination
  const [page, setPage] = useQueryState(
    PAGE_KEY,
    parseAsInteger.withOptions(queryStateOptions).withDefault(1)
  );
  const [perPage, setPerPage] = useQueryState(
    pageSizeKey,
    parseAsInteger
      .withOptions(queryStateOptions)
      .withDefault(initialState?.pagination?.pageSize ?? 10)
  );

  // Global search state
  const [globalSearch, setGlobalSearch] = useQueryState(
    GLOBAL_SEARCH_KEY,
    parseAsString.withOptions({
      ...queryStateOptions
    })
  );

  // Simple sorting states
  const [sortBy, setSortBy] = useQueryState(
    SORT_BY_KEY,
    parseAsString.withOptions(queryStateOptions)
  );
  const [sortOrder, setSortOrder] = useQueryState(
    SORT_ORDER_KEY,
    parseAsStringEnum(['asc', 'desc'])
      .withOptions(queryStateOptions)
      .withDefault('desc')
  );

  // Complex sorting state (for future advanced sorting)
  const columnIds = React.useMemo(() => {
    return new Set(
      columns.map((column) => column.id).filter(Boolean) as string[]
    );
  }, [columns]);

  const pagination: PaginationState = React.useMemo(() => {
    return {
      pageIndex: Math.max(0, page - 1),
      pageSize: Math.max(1, perPage)
    };
  }, [page, perPage]);

  const onPaginationChange = React.useCallback(
    (updaterOrValue: Updater<PaginationState>) => {
      try {
        if (typeof updaterOrValue === 'function') {
          const newPagination = updaterOrValue(pagination);
          void setPage(Math.max(1, newPagination.pageIndex + 1));
          void setPerPage(Math.max(1, newPagination.pageSize));
        } else {
          void setPage(Math.max(1, updaterOrValue.pageIndex + 1));
          void setPerPage(Math.max(1, updaterOrValue.pageSize));
        }
      } catch (error) {
        console.error('Error updating pagination:', error);
      }
    },
    [pagination, setPage, setPerPage]
  );

  // Create sorting state based on strategy
  const sorting: SortingState = React.useMemo(() => {
    if (sortingStrategy === 'simple') {
      if (sortBy) {
        return [{ id: sortBy, desc: sortOrder === 'desc' }];
      }
      return [];
    }
    return [];
  }, [sortingStrategy, sortBy, sortOrder]);

  const onSortingChange = React.useCallback(
    (updaterOrValue: Updater<SortingState>) => {
      try {
        const newSorting =
          typeof updaterOrValue === 'function'
            ? updaterOrValue(sorting)
            : updaterOrValue;

        if (sortingStrategy === 'simple') {
          if (newSorting.length > 0) {
            const firstSort = newSorting[0];
            if (firstSort) {
              void setSortBy(firstSort.id);
              void setSortOrder(firstSort.desc ? 'desc' : 'asc');
            }
          } else {
            void setSortBy(null);
            void setSortOrder('desc');
          }
        }
      } catch (error) {
        console.error('Error updating sorting:', error);
      }
    },
    [sorting, sortingStrategy, setSortBy, setSortOrder]
  );

  // Global search handler with debouncing
  const debouncedSetGlobalSearch = useDebouncedCallback((value: string) => {
    try {
      void setPage(1); // Reset to first page when searching
      void setGlobalSearch(value || null);
    } catch (error) {
      console.error('Error updating global search:', error);
    }
  }, debounceMs);

  const handleGlobalSearchChange = React.useCallback(
    (value: string) => {
      debouncedSetGlobalSearch(value);
    },
    [debouncedSetGlobalSearch]
  );

  // Filter handling
  const filterableColumns = React.useMemo(() => {
    return columns.filter((column) => column.enableColumnFilter);
  }, [columns]);

  const filterParsers = React.useMemo(() => {
    return filterableColumns.reduce<
      Record<string, Parser<string> | Parser<string[]>>
    >((acc, column) => {
      const columnId = column.id;
      if (!columnId) return acc;

      if (column.meta?.options) {
        acc[columnId] = parseAsArrayOf(
          parseAsString,
          ARRAY_SEPARATOR
        ).withOptions(queryStateOptions);
      } else {
        acc[columnId] = parseAsString.withOptions(queryStateOptions);
      }
      return acc;
    }, {});
  }, [filterableColumns, queryStateOptions]);

  const [filterValues, setFilterValues] = useQueryStates(filterParsers);

  const debouncedSetFilterValues = useDebouncedCallback(
    (values: typeof filterValues) => {
      try {
        void setPage(1);
        void setFilterValues(values);
      } catch (error) {
        console.error('Error updating filter values:', error);
      }
    },
    debounceMs
  );

  const initialColumnFilters: ColumnFiltersState = React.useMemo(() => {
    return Object.entries(filterValues).reduce<ColumnFiltersState>(
      (filters, [key, value]) => {
        if (value !== null && value !== undefined) {
          let processedValue: string | string[];

          if (Array.isArray(value)) {
            processedValue = value.filter(Boolean);
          } else if (typeof value === 'string') {
            processedValue = /[^a-zA-Z0-9\s]/.test(value)
              ? value.split(/[^a-zA-Z0-9\s]+/).filter(Boolean)
              : [value];
          } else {
            processedValue = [String(value)];
          }

          if (processedValue.length > 0) {
            filters.push({
              id: key,
              value: processedValue
            });
          }
        }
        return filters;
      },
      []
    );
  }, [filterValues]);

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

          const filterUpdates = next.reduce<
            Record<string, string | string[] | null>
          >((acc, filter) => {
            if (filterableColumns.find((column) => column.id === filter.id)) {
              acc[filter.id] = filter.value as string | string[];
            }
            return acc;
          }, {});

          for (const prevFilter of prev) {
            if (!next.some((filter) => filter.id === prevFilter.id)) {
              filterUpdates[prevFilter.id] = null;
            }
          }

          // Apply filters immediately without debounce
          void setPage(1);
          void setFilterValues(filterUpdates);

          return next;
        });
      } catch (error) {
        console.error('Error updating column filters:', error);
      }
    },
    [setFilterValues, setPage, filterableColumns]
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
      columnFilters,
      globalFilter: enableGlobalSearch ? (globalSearch ?? '') : undefined
    },
    defaultColumn: {
      ...tableProps.defaultColumn,
      enableColumnFilter: false
    },
    enableRowSelection: true,
    enableGlobalFilter: enableGlobalSearch,
    onRowSelectionChange: setRowSelection,
    onPaginationChange,
    onSortingChange,
    onColumnFiltersChange,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: enableGlobalSearch ? setGlobalSearch : undefined,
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
    shallow,
    debounceMs,
    throttleMs,
    globalSearch: globalSearch ?? '',
    onGlobalSearchChange: enableGlobalSearch
      ? handleGlobalSearchChange
      : undefined,
    currentState: {
      page,
      perPage,
      sortBy,
      sortOrder,
      filterValues,
      globalSearch
    }
  };
}
