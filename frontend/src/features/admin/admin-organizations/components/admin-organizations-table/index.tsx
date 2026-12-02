'use client';

import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import { useMemo, useState } from 'react';
import { createOrganizationColumns } from './columns';

interface OrganizationsTableProps<TData> {
  data: TData[];
  totalItems: number;
  onRefresh?: () => void;
}

export function OrganizationsTable<TData>({
  data,
  totalItems,
  onRefresh
}: OrganizationsTableProps<TData>) {
  const [pageSize] = useQueryState('pageSize', parseAsInteger.withDefault(10));
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const pageCount = Math.ceil(totalItems / pageSize);

  // Create columns with actual data for filter options - same as job table
  const columns = useMemo(() => {
    return createOrganizationColumns(data as any[]) as ColumnDef<TData>[];
  }, [data]);

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount: pageCount,
    shallow: false,
    debounceMs: 500,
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
      router.refresh();
    }
  };

  // Action bar for bulk operations - same as job table
  const actionBar = useMemo(() => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    if (selectedRows.length === 0) return null;

    return (
      <div className='flex items-center gap-2'>
        <span className='text-muted-foreground text-sm'>
          {selectedRows.length} row(s) selected
        </span>
        <Button variant='outline' size='sm'>
          Bulk Actions
        </Button>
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
        <Button
          variant='outline'
          size='sm'
          onClick={handleRefresh}
          disabled={isRefreshing}
          className='h-8 bg-transparent'
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
