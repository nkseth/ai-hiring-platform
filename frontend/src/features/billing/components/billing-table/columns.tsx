"use client"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/ui/table/data-table-column-header"
import type { Column, ColumnDef } from "@tanstack/react-table"
import { formatDistanceToNow } from "date-fns"
import { CreditCard, DollarSign, Check, X, AlertCircle, Text } from "lucide-react"
import { CellAction } from "./cell-action"
import { LocaleLink } from "@/components/locale-link"

// Define account type options for filtering
const accountTypeOptions = [
  { label: "Prepaid", value: "PREPAID" },
  { label: "Postpaid", value: "POSTPAID" },
]

// Define limit type options for filtering
const limitTypeOptions = [
  { label: "Hard", value: "HARD" },
  { label: "Soft", value: "SOFT" },
]

// Define active status options for filtering
const activeStatusOptions = [
  { label: "Active", value: "true" },
  { label: "Inactive", value: "false" },
]

export const columns: ColumnDef<any>[] = [
  {
    id: "name",
    accessorKey: "name",
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title="Account Name" />
    ),
    cell: ({ row }) => (
      <LocaleLink href={`/dashboard/billing/accounts/${row.original.id}`}>
        <div className="flex items-center">
          <CreditCard className="mr-2 h-4 w-4 text-muted-foreground" />
          <div className="font-medium">{row.getValue<string>("name")}</div>
        </div>
      </LocaleLink>
    ),
    meta: {
      label: "Name",
      placeholder: "Search accounts...",
      variant: "text",
      icon: Text,
    },
    enableColumnFilter: true,
  },
  {
    id: "accountType",
    accessorKey: "accountType",
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title="Account Type" />
    ),
    cell: ({ row }) => {
      const accountType = row.getValue<string>("accountType")
      return (
        <Badge variant="outline" className="capitalize">
          {accountType === "PREPAID" ? "Prepaid" : "Postpaid"}
        </Badge>
      )
    },
    enableColumnFilter: true,
    meta: {
      label: "Account Type",
      variant: "multiSelect",
      options: accountTypeOptions,
    },
  },
  {
    id: "currency",
    accessorKey: "currency",
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title="Currency" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center">
        {/* <DollarSign className="mr-2 h-4 w-4 text-muted-foreground" /> */}
        {row.getValue<string>("currency")}
      </div>
    ),
    meta: {
      label: 'Currency'
    },
  },
  {
    id: "limitType",
    accessorKey: "limitType",
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title="Limit Type" />
    ),
    cell: ({ row }) => {
      const limitType = row.getValue<string>("limitType")
      return (
        <Badge variant="outline" className="capitalize">
          {limitType === "HARD" ? "Hard" : "Soft"}
        </Badge>
      )
    },
    enableColumnFilter: true,
    meta: {
      label: "Limit Type",
      variant: "multiSelect",
      options: limitTypeOptions,
    },
  },
  {
    id: "usageLimit",
    accessorKey: "usageLimit",
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title="Usage Limit" />
    ),
    cell: ({ row }) => (
      <div className="font-medium">
        {row.getValue<number>("usageLimit").toLocaleString()} {row.original.currency}
      </div>
    ),
    meta: {
      label: 'Usage Limit'
    },
  },
  {
    id: "isDefault",
    accessorKey: "isDefault",
    header: ({ column }: { column: Column<any, unknown> }) => <DataTableColumnHeader column={column} title="Default" />,
    cell: ({ row }) => {
      const isDefault = row.getValue<boolean>("isDefault")
      return (
        <Badge variant={isDefault ? "default" : "secondary"}>
          {isDefault ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
        </Badge>
      )
    },
    meta: {
      label: 'Is Default'
    },
  },
  {
    id: "isActive",
    accessorKey: "isActive",
    header: ({ column }: { column: Column<any, unknown> }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => {
      const isActive = row.getValue<boolean>("isActive")
      const Icon = isActive ? Check : AlertCircle

      return (
        <Badge variant={isActive ? "default" : "secondary"} className="capitalize">
          <Icon className="mr-1 h-3 w-3" />
          {isActive ? "Active" : "Inactive"}
        </Badge>
      )
    },
    enableColumnFilter: true,
    meta: {
      label: "Status",
      variant: "multiSelect",
      options: activeStatusOptions,
    },
  },
  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: ({ column }: { column: Column<any, unknown> }) => <DataTableColumnHeader column={column} title="Created" />,
    cell: ({ row }) => {
      const createdAt = row.getValue<string>("createdAt")
      if (!createdAt) return <div>N/A</div>

      const date = new Date(createdAt)
      return <div className="text-muted-foreground">{formatDistanceToNow(date, { addSuffix: true })}</div>
    },
    meta: {
      label: 'Created At'
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <CellAction data={row.original} />,
    meta: {
      label: 'Actions'
    },
  },
]
