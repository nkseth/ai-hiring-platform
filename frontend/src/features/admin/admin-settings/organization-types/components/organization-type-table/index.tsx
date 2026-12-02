"use client"

import { DataTable } from "@/components/ui/table/data-table"
import { DataTableToolbar } from "@/components/ui/table/data-table-toolbar"
import { useDataTable } from "@/hooks/use-data-table"
import type { ColumnDef } from "@tanstack/react-table"
import { parseAsString, parseAsStringEnum, useQueryState } from "nuqs"

interface OrganizationTypesTableProps<TData, TValue> {
  data: TData[]
  totalItems: number
  columns: ColumnDef<TData, TValue>[]
}

export function OrganizationTypesTable<TData, TValue>({
  data,
  totalItems,
  columns,
}: OrganizationTypesTableProps<TData, TValue>) {
  const [sortBy] = useQueryState("sortBy", parseAsString.withDefault("name"))
  const [sortOrder] = useQueryState("sortOrder", parseAsStringEnum(["asc", "desc"]).withDefault("asc"))

  const { table } = useDataTable({
    data,
    columns,
    pageCount: 1, // No pagination
    shallow: false,
    debounceMs: 500,
  })

  return (
    <DataTable table={table}>
      <DataTableToolbar table={table} />
    </DataTable>
  )
}
