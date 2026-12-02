'use client';

import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createJobRequestColumns } from './columns';
import { DataTable } from '@/components/ui/table/data-table';
import type { JobRequest } from '@/types/job-request';
import { useTranslation } from '@/components/providers/i18n-provider';

interface JobRequestTableProps {
  data: JobRequest[];
  totalItems: number;
  filterOptions?: {
    jobTypeOptions: { label: string; value: string }[];
    jobCategoryOptions: { label: string; value: string }[];
    locationOptions: { label: string; value: string }[];
  };
}

export function JobRequestTable({
  data,
  totalItems,
  filterOptions
}: JobRequestTableProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Calculate page count with safety checks
  const pageCount = useMemo(() => {
    const count = Math.ceil(Math.max(0, totalItems) / 10);
    return Math.max(1, count);
  }, [totalItems]);

  // Create columns with filter options
  const columns = useMemo(() => {
    return createJobRequestColumns(filterOptions) as ColumnDef<JobRequest>[];
  }, [filterOptions]);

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

  // Action bar for bulk operations
  const actionBar = useMemo(() => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    if (selectedRows.length === 0) return null;

    return (
      <div className='flex items-center gap-2'>
        <span className='text-muted-foreground text-sm'>
          {selectedRows.length} row(s) selected
        </span>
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
          className='h-8'
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          {t('jobs.jobRequests.refresh')}
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
