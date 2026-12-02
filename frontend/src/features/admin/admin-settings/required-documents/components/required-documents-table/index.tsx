'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { useState, useMemo, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createDocumentColumns } from './columns';

interface Pagination {
  page: number;
  pageSize: number;
  totalPages: number;
  total: number;
}

interface DocumentTableParams<TData> {
  data: TData[];
  totalItems: number;
  pagination: Pagination;
  onRefresh?: () => Promise<void> | void;
}

export function DocumentTable<TData>({
  data,
  totalItems,
  pagination,
  onRefresh
}: DocumentTableParams<TData>) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Create columns with actual data for filter options
  const columns = useMemo(() => {
    return createDocumentColumns(data as any[]) as ColumnDef<TData>[];
  }, [data]);
  console.log(data);

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount: pagination.totalPages,
    shallow: false,
    debounceMs: 500,
    sortingStrategy: 'simple',
    pageSizeKey: 'pageSize',
    enableAdvancedFilter: false,
    enableGlobalSearch: true
  });

  const handleRefresh = async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } catch (error) {
        console.error('Error refreshing documents:', error);
      } finally {
        setIsRefreshing(false);
      }
    } else {
      // Fallback to router refresh with transition
      setIsRefreshing(true);
      startTransition(() => {
        router.refresh();
      });

      // Reset loading state after a reasonable delay
      setTimeout(() => {
        setIsRefreshing(false);
      }, 1000);
    }
  };

  // Action bar for bulk operations
  const actionBar = useMemo(() => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    if (selectedRows.length === 0) return null;

    return (
      <div className='flex items-center gap-2'>
        <span className='text-muted-foreground text-sm'>
          {selectedRows.length} document(s) selected
        </span>
        <Button variant='outline' size='sm'>
          Bulk Actions
        </Button>
      </div>
    );
  }, [table]);

  const isLoading = isRefreshing || isPending;

  return (
    <DataTable table={table} actionBar={actionBar}>
      <DataTableToolbar
        table={table}
        globalSearch={globalSearch}
        onGlobalSearchChange={onGlobalSearchChange}
        enableGlobalSearch={true}
      >
        <Button
          variant='outline'
          size='sm'
          onClick={handleRefresh}
          disabled={isLoading}
          className='h-8 bg-transparent'
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
