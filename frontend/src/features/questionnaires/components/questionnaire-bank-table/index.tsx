"use client"

import { Button } from "@/components/ui/button"
import { useDataTable } from "@/hooks/use-data-table"
import { Questionnaire } from "@/types/questionnaire"
import { RefreshCw } from 'lucide-react'
import { useRouter } from "next/navigation"
import { parseAsInteger, useQueryState } from "nuqs"
import { useMemo, useState, useTransition } from "react"
import { questionnaireBankColumns } from "./columns"
import { DataTable } from "@/components/ui/table/data-table"
import { DataTableToolbar } from "@/components/ui/table/data-table-toolbar"

interface QuestionnaireBankTableProps {
  data: Questionnaire[]
  totalItems: number
  onRefresh?: () => Promise<void> | void
}

export function QuestionnaireBankTable({ 
  data, 
  totalItems,
  onRefresh
}: QuestionnaireBankTableProps) {
  const [pageSize] = useQueryState("pageSize", parseAsInteger.withDefault(10))
  const router = useRouter()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isPending, startTransition] = useTransition()

  const pageCount = Math.ceil(totalItems / pageSize)

  const columns = useMemo(() => questionnaireBankColumns, [])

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
      } catch (error) {
        // Error is handled by the action
      } finally {
        setIsRefreshing(false)
      }
    } else {
      // Fallback to router refresh with transition
      setIsRefreshing(true)
      startTransition(() => {
        router.refresh()
      })
      // Reset loading state after a reasonable delay
      setTimeout(() => {
        setIsRefreshing(false)
      }, 1000)
    }
  }

  const isLoading = isRefreshing || isPending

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
          disabled={isLoading} 
          className="h-8 bg-transparent"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </DataTableToolbar>
    </DataTable>
  )
}
