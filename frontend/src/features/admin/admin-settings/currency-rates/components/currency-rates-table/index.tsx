'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsString, parseAsStringEnum, useQueryState } from 'nuqs';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface CurrencyRatesTableProps<TData, TValue> {
  data: TData[];
  totalItems: number;
  columns: ColumnDef<TData, TValue>[];
  onRefresh?: () => void;
}

export function CurrencyRatesTable<TData, TValue>({
  data,
  totalItems,
  columns,
  onRefresh
}: CurrencyRatesTableProps<TData, TValue>) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Since this API doesn't have pagination, we'll just use the data as is
  const { table } = useDataTable({
    data,
    columns,
    pageCount: 1, // No pagination
    shallow: false,
    debounceMs: 500
  });

  return (
    <DataTable table={table}>
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
