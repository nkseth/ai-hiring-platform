"use client"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/ui/table/data-table-column-header"
import type { Column, ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { 
  Activity, 
  Calendar, 
  DollarSign, 
  FileText, 
  Hash,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Zap
} from "lucide-react"

// Define service type options for filtering
const serviceTypeOptions = [
  { label: "Assessment", value: "ASSESSMENT" },
  { label: "Interview", value: "INTERVIEW" },
  { label: "Job Posting", value: "JOB_POSTING" },
  { label: "Candidate Search", value: "CANDIDATE_SEARCH" },
  { label: "Email Campaign", value: "EMAIL_CAMPAIGN" },
  { label: "Video Analysis", value: "VIDEO_ANALYSIS" },
]

// Define status options for filtering
const statusOptions = [
  { label: "Completed", value: "COMPLETED" },
  { label: "Processing", value: "PROCESSING" },
  { label: "Failed", value: "FAILED" },
  { label: "Pending", value: "PENDING" },
]

// Usage transaction type definition
export interface UsageTransaction {
  id: string
  service: string
  description: string
  creditsUsed: number
  status: "COMPLETED" | "PROCESSING" | "FAILED" | "PENDING"
  userId: string
  userName: string
  timestamp: string
  metadata?: {
    jobId?: string
    candidateId?: string
    assessmentId?: string
    [key: string]: any
  }
}

export const usageColumns: ColumnDef<UsageTransaction>[] = [
  {
    id: "timestamp",
    accessorKey: "timestamp",
    header: ({ column }: { column: Column<UsageTransaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Date & Time" />
    ),
    cell: ({ row }) => {
      const timestamp = row.getValue<string>("timestamp")
      return (
        <div className="flex flex-col">
          <div className="font-medium">
            {format(new Date(timestamp), "MMM dd, yyyy")}
          </div>
          <div className="text-xs text-muted-foreground">
            {format(new Date(timestamp), "HH:mm:ss")}
          </div>
        </div>
      )
    },
    meta: {
      label: "Date Range",
      variant: "date",
      icon: Calendar,
    },
    enableColumnFilter: true,
  },
  {
    id: "service",
    accessorKey: "service",
    header: ({ column }: { column: Column<UsageTransaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Service" />
    ),
    cell: ({ row }) => {
      const service = row.getValue<string>("service")
      const getServiceIcon = (service: string) => {
        switch (service) {
          case "ASSESSMENT":
            return <FileText className="h-4 w-4" />
          case "INTERVIEW":
            return <Users className="h-4 w-4" />
          case "JOB_POSTING":
            return <Hash className="h-4 w-4" />
          case "CANDIDATE_SEARCH":
            return <Users className="h-4 w-4" />
          case "EMAIL_CAMPAIGN":
            return <Activity className="h-4 w-4" />
          case "VIDEO_ANALYSIS":
            return <Zap className="h-4 w-4" />
          default:
            return <Activity className="h-4 w-4" />
        }
      }
      
      return (
        <div className="flex items-center gap-2">
          {getServiceIcon(service)}
          <span className="font-medium">{service.replace('_', ' ')}</span>
        </div>
      )
    },
    meta: {
      label: "Service Type",
      variant: "select",
      options: serviceTypeOptions,
      icon: Activity,
    },
    enableColumnFilter: true,
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
  },
  {
    id: "description",
    accessorKey: "description",
    header: ({ column }: { column: Column<UsageTransaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Description" />
    ),
    cell: ({ row }) => {
      const description = row.getValue<string>("description")
      return (
        <div className="max-w-[300px] truncate" title={description}>
          {description}
        </div>
      )
    },
    meta: {
      label: "Description",
      placeholder: "Search descriptions...",
      variant: "text",
      icon: FileText,
    },
    enableColumnFilter: true,
  },
  {
    id: "creditsUsed",
    accessorKey: "creditsUsed",
    header: ({ column }: { column: Column<UsageTransaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Credits Used" />
    ),
    cell: ({ row }) => {
      const credits = row.getValue<number>("creditsUsed")
      return (
        <div className="flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          <span className="font-semibold">{credits.toLocaleString()}</span>
        </div>
      )
    },
    meta: {
      label: "Credits Range",
      variant: "range",
      icon: DollarSign,
    },
    enableColumnFilter: true,
  },
  {
    id: "status",
    accessorKey: "status",
    header: ({ column }: { column: Column<UsageTransaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.getValue<string>("status")
      const getStatusVariant = (status: string) => {
        switch (status) {
          case "COMPLETED":
            return "default"
          case "PROCESSING":
            return "secondary"
          case "FAILED":
            return "destructive"
          case "PENDING":
            return "outline"
          default:
            return "secondary"
        }
      }
      
      const getStatusIcon = (status: string) => {
        switch (status) {
          case "COMPLETED":
            return <CheckCircle className="h-3 w-3" />
          case "PROCESSING":
            return <Clock className="h-3 w-3" />
          case "FAILED":
            return <XCircle className="h-3 w-3" />
          case "PENDING":
            return <Clock className="h-3 w-3" />
          default:
            return <Clock className="h-3 w-3" />
        }
      }
      
      return (
        <Badge variant={getStatusVariant(status) as any} className="flex items-center gap-1">
          {getStatusIcon(status)}
          {status}
        </Badge>
      )
    },
    meta: {
      label: "Status",
      variant: "select",
      options: statusOptions,
      icon: CheckCircle,
    },
    enableColumnFilter: true,
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
  },
  {
    id: "userName",
    accessorKey: "userName",
    header: ({ column }: { column: Column<UsageTransaction, unknown> }) => (
      <DataTableColumnHeader column={column} title="User" />
    ),
    cell: ({ row }) => {
      const userName = row.getValue<string>("userName")
      return (
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span>{userName}</span>
        </div>
      )
    },
    meta: {
      label: "User Name",
      placeholder: "Search users...",
      variant: "text",
      icon: Users,
    },
    enableColumnFilter: true,
  },
]
