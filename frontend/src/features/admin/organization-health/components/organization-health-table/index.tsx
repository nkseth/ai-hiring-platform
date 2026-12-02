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
import { createOrganizationHealthColumns } from './columns';

interface OrganizationHealthTableProps<TData> {
  data: TData[];
  totalItems: number;
}

export function OrganizationHealthTable<TData>({
  data,
  totalItems
}: OrganizationHealthTableProps<TData>) {
  const [pageSize] = useQueryState('pageSize', parseAsInteger.withDefault(20));
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const pageCount = Math.ceil(totalItems / pageSize);

  const columns = useMemo(
    () => createOrganizationHealthColumns() as ColumnDef<TData>[],
    []
  );

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount,
    shallow: false,
    debounceMs: 500,
    pageSizeKey: 'pageSize',
    enableAdvancedFilter: false,
    enableGlobalSearch: true
  });

  const handleRefresh = () => {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => setIsRefreshing(false), 1000);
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
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
