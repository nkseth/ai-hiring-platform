'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Pagination {
  page: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
}

interface MemberTableParams<TData, TValue> {
  data: TData[];
  totalItems: number;
  columns: ColumnDef<TData, TValue>[];
  pagination: Pagination;
  onRefresh?: () => void;
}

export function MemberTable<TData, TValue>({
  data,
  totalItems,
  columns,
  pagination,
  onRefresh
}: MemberTableParams<TData, TValue>) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPending, startTransition] = useTransition();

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
      } finally {
        setIsRefreshing(false);
      }
    } else {
      // Fallback to router.refresh with transition and spinner
      setIsRefreshing(true);
      startTransition(() => {
        router.refresh();
      });
      setTimeout(() => {
        setIsRefreshing(false);
      }, 1000);
    }
  };

  return (
    <DataTable table={table}>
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
          disabled={isRefreshing}
          className='h-8 bg-transparent'
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing || isPending ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
