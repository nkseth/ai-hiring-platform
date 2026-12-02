"use client"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/ui/table/data-table-column-header"
import type { Column, ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { Receipt, CreditCard, RotateCcw, Settings, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { IconExternalLink } from "@tabler/icons-react"
import { getInvoiceUrl } from "@/lib/actions/billing"
import { toast } from "sonner"

// Define transaction type options for filtering
const transactionTypeOptions = [
  { label: "Subscription", value: "subscription" },
  { label: "Credit Purchase", value: "credit_purchase" },
  { label: "Refund", value: "refund" },
  { label: "Adjustment", value: "adjustment" },
]

// Define status options for filtering
const statusOptions = [
  { label: "Completed", value: "completed" },
  { label: "Pending", value: "pending" },
  { label: "Failed", value: "failed" },
  { label: "Refunded", value: "refunded" },
]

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

const getTransactionIcon = (type: string) => {
  switch (type) {
    case 'subscription':
      return CreditCard
    case 'credit_purchase':
      return Receipt
    case 'refund':
      return RotateCcw
    case 'adjustment':
      return Settings
    default:
      return FileText
  }
}

const getStatusVariant = (status: string) => {
  switch (status) {
    case 'completed':
      return 'default'
    case 'pending':
      return 'secondary'
    case 'failed':
      return 'destructive'
    case 'refunded':
      return 'outline'
    default:
      return 'secondary'
  }
}

const formatCurrency = (amount: number, currency: string = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase()
  }).format(amount / 100) // Assuming amounts are in cents
}

export const transactionColumns: ColumnDef<Transaction>[] = [
  {
    id: "type",
    accessorKey: "type",
    header: ({ column }: { column: Column<Transaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Type" />
    ),
    cell: ({ row }) => {
      const type = row.getValue<string>("type")
      const Icon = getTransactionIcon(type)
      return (
        <div className="flex items-center">
          <Icon className="mr-2 h-4 w-4 text-muted-foreground" />
          <span className="capitalize font-medium">
            {type.replace('_', ' ')}
          </span>
        </div>
      )
    },
    enableColumnFilter: true,
    meta: {
      label: "Type",
      variant: "multiSelect",
      options: transactionTypeOptions,
    },
  },
  {
    id: "description",
    accessorKey: "description",
    header: ({ column }: { column: Column<Transaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Description" />
    ),
    cell: ({ row }) => (
      <div className="max-w-[300px]">
        <div className="font-medium">{row.getValue<string>("description")}</div>
        {row.original.payment_method && (
          <div className="text-sm text-muted-foreground">
            via {row.original.payment_method}
          </div>
        )}
      </div>
    ),
    meta: {
      label: "Description",
      placeholder: "Search transactions...",
      variant: "text",
      icon: FileText,
    },
    enableColumnFilter: true,
  },
  {
    id: "amount",
    accessorKey: "amount",
    header: ({ column }: { column: Column<Transaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
    cell: ({ row }) => {
      const amount = row.getValue<number>("amount")
      const currency = row.original.currency
      const type = row.original.type
      
      // Determine prefix and color based on transaction type
      let prefix = ''
      let colorClass = ''
      
      if (type === 'credit_purchase' || type === 'refund') {
        // Credits added - show green with +
        prefix = '+'
        colorClass = 'text-green-600'
      } else if (type === 'subscription') {
        // Credits consumed - show red with -
        prefix = '-'
        colorClass = 'text-red-600'
      } else if (type === 'adjustment') {
        // Reset or adjustment - show neutral, no prefix
        prefix = ''
        colorClass = ''
      }
      
      return (
        <div className="font-medium tabular-nums">
          <span className={colorClass}>
            {prefix}{formatCurrency(amount, currency)}
          </span>
        </div>
      )
    },
  },
  {
    id: "status",
    accessorKey: "status",
    header: ({ column }: { column: Column<Transaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.getValue<string>("status")
      return (
        <Badge variant={getStatusVariant(status)} className="capitalize">
          {status.replace('_', ' ')}
        </Badge>
      )
    },
    enableColumnFilter: true,
    meta: {
      label: "Status",
      variant: "multiSelect",
      options: statusOptions,
    },
  },
  {
    id: "created_at",
    accessorKey: "created_at",
    header: ({ column }: { column: Column<Transaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Date" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue<string>("created_at"))
      return (
        <div className="text-sm">
          <div className="font-medium">
            {format(date, 'MMM dd, yyyy')}
          </div>
          <div className="text-muted-foreground">
            {format(date, 'HH:mm')}
          </div>
        </div>
      )
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const transaction = row.original
      
      return (
        <div className="flex items-center space-x-2">
          {transaction.invoice_id && (
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                const result = await getInvoiceUrl(transaction.invoice_id!)
                if (result?.error || !result?.url) {
                  toast.error(result?.message || 'Failed to open invoice')
                  return
                }
                window.open(result.url, '_blank')
              }}
            >
              <IconExternalLink className="h-4 w-4" />
              <span className="sr-only">View Invoice</span>
            </Button>
          )}
        </div>
      )
    },
  },
]