'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useCandidateDataTable } from '@/hooks/use-candidate-data-table';

import type { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AddCandidateButton } from '../add-candidate-button';
import { useCandidateEvents } from '@/hooks/use-candidate-event';

interface CandidatesTableProps<TData, TValue> {
  data: TData[];
  totalItems: number;
  columns: ColumnDef<TData, TValue>[];
  jobId: string;
}

export function CandidatesTable<TData, TValue>({
  data,
  totalItems,
  columns,
  jobId
}: CandidatesTableProps<TData, TValue>) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Initialize SSE connection for this job
  useCandidateEvents(Number(jobId));

  const { table, globalSearch, onGlobalSearchChange } = useCandidateDataTable({
    data,
    columns,
    jobId,
    pageCount: -1, // Will be calculated from totalItems and perPage
    totalItems,
    debounceMs: 300,
    throttleMs: 50,
    enableGlobalSearch: true,
    initialState: {
      columnVisibility: {
        appliedDate: false
      }
    }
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
        enableAdvancedFilter={true}
      >
        <div className='flex items-center gap-2'>
          <AddCandidateButton jobId={jobId} />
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
            Refresh
          </Button>
        </div>
      </DataTableToolbar>
    </DataTable>
  );
}
