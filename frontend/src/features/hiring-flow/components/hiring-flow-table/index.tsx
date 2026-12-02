'use client';

import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/ui/table/data-table';
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs';
import { StageLegend } from '../stage-legends';

interface HiringFlowTableProps<TData, TValue> {
  data: TData[];
  totalItems: number;
  columns: ColumnDef<TData, TValue>[];
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

export function HiringFlowTable<TData, TValue>({
  data,
  totalItems,
  columns,
  loading = false,
  onRefresh
}: HiringFlowTableProps<TData, TValue>) {
  const [pageSize] = useQueryState('pageSize', parseAsInteger.withDefault(10));

  const pageCount = Math.ceil(totalItems / pageSize);
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Default column visibility - show only id, name, stages, createdBy, createdAt
  const defaultColumnVisibility = {
    name: true,
    stages: true,
    createdBy: true,
    createdAt: true,
    updatedAt: false,
    actions: true
  };

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount,
    shallow: false,
    debounceMs: 500,
    enableAdvancedFilter: false,
    sortingStrategy: 'simple',
    initialState: {
      columnVisibility: defaultColumnVisibility
    },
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
      // Fallback to router refresh
      setIsRefreshing(true);
      router.refresh();
      setTimeout(() => setIsRefreshing(false), 1000);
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
        <StageLegend />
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
