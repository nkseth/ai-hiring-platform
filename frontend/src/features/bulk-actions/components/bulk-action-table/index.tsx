'use client';

import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RotateCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createBulkActionColumns } from './columns';
import { DataTable } from '@/components/ui/table/data-table';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import type { BulkActionResponse } from '@/lib/actions/bulk-operations';

interface BulkActionTableParams {
  data: BulkActionResponse[];
  totalItems: number;
  jobId?: number;
  loading?: boolean;
  error?: string;
}

export function BulkActionTable({
  data,
  totalItems,
  jobId,
  loading = false,
  error
}: BulkActionTableParams) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const pageCount = useMemo(() => {
    const count = Math.ceil(Math.max(0, totalItems) / 10);
    return Math.max(1, count);
  }, [totalItems]);

  const columns = useMemo(() => {
    return createBulkActionColumns({
      jobId: jobId ?? 0
    }) as ColumnDef<BulkActionResponse>[];
  }, [jobId]);

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount,
    shallow: false,
    debounceMs: 500,
    enableAdvancedFilter: false,
    sortingStrategy: 'simple',
    enableGlobalSearch: true
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      router.refresh();
    } finally {
      setTimeout(() => setIsRefreshing(false), 1000);
    }
  };

  return (
    <DataTable table={table}>
      {error && (
        <Alert variant='destructive' className='mb-4'>
          <AlertTriangle className='h-4 w-4' />
          <AlertTitle>Failed to load bulk actions</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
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
          disabled={isRefreshing || loading}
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
