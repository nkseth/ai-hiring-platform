'use client';

import * as React from 'react';
import {
  type ColumnDef,
  flexRender
} from '@tanstack/react-table';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { DataTablePagination } from './data-table-pagination';
import { usePostDataTable, type PostDataTableFilters } from '@/hooks/use-post-data-table';
import { getCommonPinningStyles } from '@/lib/data-table';

interface PostDataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  totalItems: number;
  defaultFilters?: Partial<PostDataTableFilters>;
  onFiltersChange: (filters: PostDataTableFilters) => void;
  isLoading?: boolean;
  toolbar?: (props: {
    table: ReturnType<typeof usePostDataTable<TData>>['table'];
    filters: PostDataTableFilters;
    updateFilters: (updates: Partial<PostDataTableFilters>, immediate?: boolean) => void;
    resetFilters: () => void;
    searchValue: string;
    onSearchChange: (value: string) => void;
    jobId?: string;
  }) => React.ReactNode;
  emptyState?: React.ReactNode;
  jobId?: string;
}

export function PostDataTable<TData, TValue>({
  columns,
  data,
  totalItems,
  defaultFilters,
  onFiltersChange,
  isLoading = false,
  toolbar,
  emptyState,
  jobId
}: PostDataTableProps<TData, TValue>) {
  const pageCount = React.useMemo(() => {
    const pageSize = defaultFilters?.pageSize ?? 10;
    return Math.ceil(totalItems / pageSize);
  }, [totalItems, defaultFilters?.pageSize]);

  const {
    table,
    filters,
    updateFilters,
    resetFilters,
    searchValue,
    onSearchChange
  } = usePostDataTable({
    data,
    columns,
    pageCount,
    defaultFilters,
    onFiltersChange
  });

  return (
    <div className="flex flex-1 flex-col space-y-4">
      {/* Toolbar */}
      {toolbar &&
        toolbar({
          table,
          filters,
          updateFilters,
          resetFilters,
          searchValue,
          onSearchChange,
          jobId
        })}

      {/* Table */}
      <div className="relative flex flex-1">
        <div className="absolute inset-0 flex overflow-hidden rounded-lg border">
          <ScrollArea className="h-full w-full">
            <Table>
              <TableHeader className="bg-muted sticky top-0 z-10">
                {table.getHeaderGroups().map((headerGroup: any) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header: any) => (
                      <TableHead
                        key={header.id}
                        colSpan={header.colSpan}
                        style={{
                          ...getCommonPinningStyles({ column: header.column })
                        }}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      <div className="flex items-center justify-center">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        <span className="ml-2">Loading...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row: any) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                    >
                      {row.getVisibleCells().map((cell: any) => (
                        <TableCell
                          key={cell.id}
                          style={{
                            ...getCommonPinningStyles({ column: cell.column })
                          }}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      {emptyState || 'No results.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-2.5">
        <DataTablePagination table={table} />
      </div>
    </div>
  );
}
