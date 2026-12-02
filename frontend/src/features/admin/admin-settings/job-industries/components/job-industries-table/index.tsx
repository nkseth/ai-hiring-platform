"use client"

import { DataTable } from "@/components/ui/table/data-table"
import { DataTableToolbar } from "@/components/ui/table/data-table-toolbar"
import { useDataTable } from "@/hooks/use-data-table"
import type { ColumnDef } from "@tanstack/react-table"
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryState } from "nuqs"

interface JobIndustriesTableProps<TData, TValue> {
  data: TData[]
  totalItems: number
  columns: ColumnDef<TData, TValue>[]
}

export function JobIndustriesTable<TData, TValue>({
  data,
  totalItems,
  columns,
}: JobIndustriesTableProps<TData, TValue>) {
  const [pageSize] = useQueryState("perPage", parseAsInteger.withDefault(10))
  const [sortBy] = useQueryState("sortBy", parseAsString.withDefault("name"))
  const [sortOrder] = useQueryState("sortOrder", parseAsStringEnum(["asc", "desc"]).withDefault("asc"))

  const pageCount = Math.ceil(totalItems / pageSize)

  const { table } = useDataTable({
    data,
    columns,
    pageCount: pageCount,
    shallow: false, // Setting to false triggers a network request with the updated querystring
    debounceMs: 500,
  })

  return (
    <DataTable table={table}>
      <DataTableToolbar table={table} />
    </DataTable>
  )
}
