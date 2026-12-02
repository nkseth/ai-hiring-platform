'use client';

import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { RotateCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { questionGroupColumns } from './columns';
import { FavoriteQuestionList } from '@/types/assessment';

interface QuestionGroupTableProps {
  data: FavoriteQuestionList[];
  totalItems: number;
}

export function QuestionGroupTable({
  data,
  totalItems
}: QuestionGroupTableProps) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPending, startTransition] = useTransition();

  const pageCount = Math.ceil(totalItems / 10);

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns: questionGroupColumns as ColumnDef<FavoriteQuestionList>[],
    pageCount,
    shallow: false,
    debounceMs: 500,
    enableAdvancedFilter: false,
    enableGlobalSearch: true
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    startTransition(() => {
      router.refresh();
    });
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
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
          <RotateCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </DataTableToolbar>
    </DataTable>
  );
}
