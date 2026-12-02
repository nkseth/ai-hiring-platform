'use client';

import { toast } from 'sonner';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, useQueryState } from 'nuqs';
import { useMemo, useState, useTransition } from 'react';
import { createAdminUsersColumns } from './columns'; // Updated import
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

interface AdminUsersProps<TData, TValue> {
  data: TData[];
  totalItems: number;
  onRefresh?: () => Promise<void> | void;
}

export function AdminUsersTable<TData, TValue>({
  data,
  totalItems,
  onRefresh
}: AdminUsersProps<TData, TValue>) {
  const [pageSize] = useQueryState('perPage', parseAsInteger.withDefault(10));
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPending, startTransition] = useTransition();

  const pageCount = Math.ceil(totalItems / pageSize);

  // Create columns with actual data for filter options
  const columns = useMemo(() => {
    return createAdminUsersColumns(data as any[]) as ColumnDef<TData, TValue>[];
  }, [data]);

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount: pageCount,
    shallow: false,
    debounceMs: 500,
    pageSizeKey: 'pageSize',
    enableAdvancedFilter: false, // Enable advanced filtering
    enableGlobalSearch: true
  });
  const handleRefresh = async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to refresh users');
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
  const isLoading = isRefreshing || isPending;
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
          disabled={isLoading}
          className='h-8 bg-transparent'
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          {'Refresh'}
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
