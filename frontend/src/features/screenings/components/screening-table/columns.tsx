"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DataTableColumnHeader } from "@/components/ui/table/data-table-column-header"
import type { ColumnDef } from "@tanstack/react-table"
import { Calendar, Clock, Briefcase, CheckCircle2, XCircle, AlertCircle, Loader2, CalendarClock, UserX } from 'lucide-react'
import { useState } from "react"

import { Screening } from "@/types/screening"
import { formatDistanceToNow } from 'date-fns'
import { CancelScreeningDialog } from "../cancel-screening-dialog"

// Cancel Button Component
interface CancelButtonProps {
  screening: Screening
  onSuccess?: () => void
}

const CancelButton: React.FC<CancelButtonProps> = ({ screening, onSuccess }) => {
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const canCancel = screening.status === "SCHEDULED"

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowCancelDialog(true)}
        disabled={!canCancel}
        title={canCancel ? undefined : 'Only scheduled screenings can be canceled'}
        className="text-destructive hover:text-destructive"
      >

        Cancel
      </Button>

      <CancelScreeningDialog
        screening={screening}
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onSuccess={onSuccess}
      />
    </>
  )
}

// Static filter options for screening status
export const SCREENING_STATUS = [
  { id: "SCHEDULED", name: "Scheduled" },
  { id: "IN_PROGRESS", name: "In Progress" },
  { id: "FAILED", name: "Failed" },
  { id: "COMPLETED", name: "Completed" },
  { id: "CANCELED", name: "Canceled" },
  { id: "RESCHEDULED", name: "Rescheduled" },
  { id: "NO_SHOW", name: "No Show" },
]

// Helper function to get status color
const getStatusColor = (status: string) => {
  switch (status) {
    case 'SCHEDULED':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
    case 'COMPLETED':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'CANCELED':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    case 'RESCHEDULED':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
    case 'IN_PROGRESS':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
    case 'FAILED':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    case 'NO_SHOW':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

const STATUS_META: Record<string, { label: string; Icon: typeof Clock }> = {
  SCHEDULED: { label: 'Scheduled', Icon: CalendarClock },
  IN_PROGRESS: { label: 'In Progress', Icon: Loader2 },
  COMPLETED: { label: 'Completed', Icon: CheckCircle2 },
  FAILED: { label: 'Failed', Icon: AlertCircle },
  CANCELED: { label: 'Canceled', Icon: XCircle },
  RESCHEDULED: { label: 'Rescheduled', Icon: CalendarClock },
  NO_SHOW: { label: 'No Show', Icon: UserX }
}

// Helper function to format date
const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function createScreeningColumns(): ColumnDef<Screening>[] {
  return [
    {
      id: 'candidate',
      accessorKey: 'candidateName',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Candidate" />
      ),
      cell: ({ row }) => {
        const screening = row.original
        const getInitials = (name: string) => {
          const names = name.trim().split(' ')
          if (names.length >= 2) {
            return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase()
          }
          return names[0]?.[0]?.toUpperCase() || ''
        }

        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs font-medium">
                {getInitials(screening.candidateName)}
              </AvatarFallback>
            </Avatar>
            <div className="grid gap-1">
              <div className="font-medium">{screening.candidateName}</div>
              <div className="text-xs text-muted-foreground">
                {screening.candidateEmail}
              </div>
              {screening.candidatePhone && (
                <div className="text-xs text-muted-foreground">
                  {screening.candidatePhone}
                </div>
              )}
            </div>
          </div>
        )
      },
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Candidate'
      }
    },
    {
      id: 'job',
      accessorKey: 'jobTitle',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Job" />
      ),
      cell: ({ row }) => {
        const screening = row.original
        return (
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-muted-foreground" />
            <div className="grid gap-1">
              <span className="font-medium">{screening.jobTitle}</span>
              {screening.jobCreator && (
                <div className="text-xs text-muted-foreground">
                  Created by: {screening.jobCreator.name}
                </div>
              )}
            </div>
          </div>
        )
      },
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Job'
      }
    },
    {
      id: 'scheduledAt',
      accessorKey: 'scheduledAt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Scheduled" />
      ),
      cell: ({ row }) => {
        const date = row.getValue<string>('scheduledAt')
        if (!date) return <div className="text-muted-foreground">-</div>
        return (
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div className="grid gap-1">
              <div className="text-sm font-medium">{formatDate(date)}</div>
              <div className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(date), { addSuffix: true })}
              </div>
            </div>
          </div>
        )
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Scheduled Date',
        variant: 'dateRange'
      },
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Status" />
      ),
      cell: ({ row }) => {
        const status = row.getValue<string>('status')
        const meta = STATUS_META[status]
        const Icon = meta?.Icon
        return (
          <Badge variant="secondary" className={`gap-1 ${getStatusColor(status)}`}>
            {Icon && <Icon className="h-3 w-3" aria-hidden />}
            {meta?.label ?? status}
          </Badge>
        )
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: 'Status',
        variant: 'select',
        options: SCREENING_STATUS.map(status => ({
          label: status.name,
          value: status.id
        }))
      },
    },
    {
      id: 'timeline',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Timeline" />
      ),
      cell: ({ row }) => {
        const screening = row.original
        const started = screening.startedAt
        const completed = screening.completedAt

        return (
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <div className="grid gap-1 text-xs">
              {started && (
                <div className="text-muted-foreground">
                  Started: {formatDate(started)}
                </div>
              )}
              {completed && (
                <div className="text-muted-foreground">
                  Completed: {formatDate(completed)}
                </div>
              )}
              {!started && !completed && (
                <div className="text-muted-foreground">Not started</div>
              )}
            </div>
          </div>
        )
      },
      enableSorting: false,
      enableColumnFilter: false,
      meta: {
        label: 'Timeline'
      }
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const screening = row.original
        const isCanceled = screening.status === "CANCELED"
        if (isCanceled) {
          return <div className="text-muted-foreground">No Actions</div>
        }
        return (
          <CancelButton
            screening={row.original}
            onSuccess={() => {
              // You can add refresh logic here if needed
            }}
          />
        )
      },
      enableSorting: false,
      enableColumnFilter: false,
    },
  ]
}