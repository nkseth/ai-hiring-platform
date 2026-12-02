'use client'

import { useState, useEffect, Suspense } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { DataTable } from "@/components/ui/table/data-table"
import { DataTableToolbar } from "@/components/ui/table/data-table-toolbar"
import { useDataTable } from "@/hooks/use-data-table"
import { getTransactionHistory } from "@/lib/actions/billing"
import { transactionColumns } from "./transaction-table/columns"
import { Button } from "@/components/ui/button"
import { IconRefresh, IconDownload } from "@tabler/icons-react"
import { ErrorBoundary } from "@/components/error-boundary"

interface Transaction {
  id: string
  type: 'subscription' | 'credit_purchase' | 'refund' | 'adjustment'
  amount: number
  currency: string
  description: string
  status: 'completed' | 'pending' | 'failed' | 'refunded'
  created_at: string
  invoice_id?: string
  payment_method?: string
}

export function TransactionHistory() {
  const [data, setData] = useState<Transaction[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Ensure component is mounted (client-side only)
  useEffect(() => {
    setMounted(true)
  }, [])

  const fetchTransactions = async (params?: { page?: number; limit?: number }) => {
    try {
      const result = await getTransactionHistory(params)
      
      if (result?.error) {
        setError(result.message || 'Failed to load transaction history')
        return
      }
      
      setData(result.transactions || [])
      setTotalItems(result.pagination?.total || 0)
      setError(null)
    } catch (err) {
      setError('Failed to load transaction history')
    }
  }

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true)
      await fetchTransactions({ page: 1, limit: 10 })
      setLoading(false)
    }
    
    loadInitialData()
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchTransactions({ page: 1, limit: 10 })
    setRefreshing(false)
  }

  const handleExport = () => {
    if (data.length === 0) return

    const headers = ['id', 'type', 'amount', 'currency', 'description', 'status', 'created_at', 'invoice_id']
    const rows = data.map((t) => headers.map((h) => JSON.stringify((t as any)[h] ?? '')).join(','))
    const csv = [headers.join(','), ...rows].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const pageCount = Math.ceil(totalItems / 10)

  const { table } = useDataTable({
    data,
    columns: transactionColumns,
    pageCount: pageCount,
    shallow: false,
    debounceMs: 500,
  })

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex justify-between items-center animate-pulse">
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded w-32" />
                  <div className="h-3 bg-muted rounded w-24" />
                </div>
                <div className="h-4 bg-muted rounded w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <Button onClick={handleRefresh} variant="outline">
              <IconRefresh className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Transaction History</CardTitle>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <IconRefresh className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleExport}
            >
              <IconDownload className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {!mounted ? (
          <div className="h-64 animate-pulse bg-muted rounded-lg" />
        ) : data.length > 0 ? (
          <ErrorBoundary fallback={
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">Error loading transaction table. Please refresh the page.</p>
            </div>
          }>
            <Suspense fallback={
              <div className="h-64 animate-pulse bg-muted rounded-lg" />
            }>
              <DataTable table={table}>
                <DataTableToolbar table={table} />
              </DataTable>
            </Suspense>
          </ErrorBoundary>
        ) : (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">No transactions found</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}