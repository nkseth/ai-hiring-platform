'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import type { ColumnDef } from '@tanstack/react-table';

interface PhoneAgentTableProps<TData, TValue> {
  data: TData[];
  columns: ColumnDef<TData, TValue>[];
  pageCount: number;
}

export function PhoneAgentTable<TData, TValue>({
  data,
  columns,
  pageCount
}: PhoneAgentTableProps<TData, TValue>) {

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount,
    shallow: false,
    debounceMs: 500,
    enableAdvancedFilter: false, // Enable advanced filtering
    enableGlobalSearch: true

  });

  return (
    <DataTable table={table}>
      <DataTableToolbar table={table}       
        globalSearch={globalSearch}
        onGlobalSearchChange={onGlobalSearchChange}
        enableGlobalSearch={true}/>
    </DataTable>
  );
}