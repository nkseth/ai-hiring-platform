"use client"

import { Button } from "@/components/ui/button"
import { useDataTable } from "@/hooks/use-data-table"
import { Screening } from "@/types/screening"
import type { ColumnDef } from "@tanstack/react-table"
import { RefreshCw } from 'lucide-react'
import { useRouter } from "next/navigation"
import { parseAsInteger, useQueryState } from "nuqs"
import { useMemo, useState, useTransition } from "react"
import { createScreeningColumns } from "./columns"
import { DataTable } from "@/components/ui/table/data-table"
import { DataTableToolbar } from "@/components/ui/table/data-table-toolbar"

interface ScreeningTableProps<TData> {
  data: TData[]
  totalItems: number
  onRefresh?: () => Promise<void> | void
}

export function ScreeningTable<TData extends Screening>({ data, totalItems, onRefresh }: ScreeningTableProps<TData>) {
  const [pageSize] = useQueryState("pageSize", parseAsInteger.withDefault(10))
  const router = useRouter()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isPending, startTransition] = useTransition()

  const pageCount = Math.ceil(totalItems / pageSize)

  // Create columns with actual data for filter options
  const columns = useMemo(() => {
    return createScreeningColumns() as ColumnDef<TData>[]
  }, [])

  const { table, globalSearch, onGlobalSearchChange } = useDataTable({
    data,
    columns,
    pageCount: pageCount,
    shallow: false,
    debounceMs: 500,
    pageSizeKey: "pageSize",
    enableAdvancedFilter: false,
    enableGlobalSearch: true,
  })

  const handleRefresh = async () => {
    if (onRefresh) {
      setIsRefreshing(true)
      try {
        await onRefresh()
      } finally {
        setIsRefreshing(false)
      }
    } else {
      // Fallback to router.refresh with transition and spinner
      setIsRefreshing(true)
      startTransition(() => {
        router.refresh()
      })
      setTimeout(() => {
        setIsRefreshing(false)
      }, 1000)
    }
  }

  return (
    <DataTable table={table}>
      <DataTableToolbar
        table={table}
        globalSearch={globalSearch}
        onGlobalSearchChange={onGlobalSearchChange}
        enableGlobalSearch={true}
      >
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing || isPending}
          className="h-8 bg-transparent"
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${isRefreshing || isPending ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </DataTableToolbar>
    </DataTable>
  )
}