'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, useQueryState } from 'nuqs';
import { Button } from '@/components/ui/button';
import { RotateCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Role } from '@/lib/actions/rbac';

interface RolesTableProps {
  data: Role[];
  totalItems: number;
  columns: ColumnDef<Role>[];
}

export function RolesTable({ data, totalItems, columns }: RolesTableProps) {
  const [pageSize] = useQueryState('pageSize', parseAsInteger.withDefault(10));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const router = useRouter();
  const pageCount = Math.ceil(totalItems / pageSize);

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount: pageCount,
    shallow: false,
    debounceMs: 500,
    enableAdvancedFilter: false,
    sortingStrategy: 'simple',
    enableGlobalSearch: true
  });

  const handleRefresh = async () => {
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
          className='h-8'
        >
          <RotateCw
            className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
