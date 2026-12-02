"use client"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/ui/table/data-table-column-header"
import Image from "next/image"
import type { ColumnDef } from "@tanstack/react-table"
import { Calendar, User, Link as LinkIcon } from 'lucide-react'
import { InterviewActionCell } from "./action-cell"
import { Interview } from "@/types/interview"
import { InterviewTitleCell } from "./interview-title-cell"


// Static filter options for interview status
export const INTERVIEW_STATUS = [
  { id: "SCHEDULED", name: "Scheduled" },
  { id: "RESCHEDULED", name: "Rescheduled" },
  { id: "COMPLETED", name: "Completed" },
  { id: "NO_SHOW", name: "No Show" },
  { id: "CANCELLED", name: "Cancelled" },
]

// Static filter options for interview type
export const INTERVIEW_TYPE = [
  { id: "manual", name: "Manual" },
  { id: "google", name: "Google Meet" },
  { id: "microsoft", name: "Microsoft Teams" },
]

// Helper function to get status badge variant
const getStatusBadgeVariant = (status: string) => {
  switch (status.toUpperCase()) {
    case "SCHEDULED":
      return "default" as const
    case "IN_PROGRESS":
      return "secondary" as const
    case "COMPLETED":
      return "outline" as const
    case "CANCELLED":
      return "destructive" as const
    case "NO_SHOW":
      return "destructive" as const
    default:
      return "outline" as const
  }
}

// Helper function to format date
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export const createInterviewColumns = (): ColumnDef<Interview>[] => {
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'google':
        return (
          <Image
            src="/icons/google-meet.svg"
            alt="Google Meet"
            width={16}
            height={16}
          />
        )
      case 'microsoft':
        return (
          <Image
            src="/icons/microsoft-teams.svg"
            alt="Microsoft Teams"
            width={16}
            height={16}
          />
        )
      default:
        return (<LinkIcon className="h-2 w-2" />)
    }
  }

  // Convert static options to filter format
  const statusFilterOptions = INTERVIEW_STATUS.map((status) => ({
    label: status.name,
    value: status.id,
  }))

  const typeFilterOptions = INTERVIEW_TYPE.map((type) => ({
    label: type.name,
    value: type.id,
  }))


  return [
      {
      id: "title",
      accessorFn: (row) => row.metadata?.title || "Interview Session",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Title" />,
      cell: ({ row }) => {
        const title = row.getValue("title") as string
        return (
          <InterviewTitleCell 
            interview={row.original} 
            title={title}
          />
        )
      },
      enableSorting: false,
      enableColumnFilter: false,
    },
     
    {
      id: "jobTitle",
      accessorFn: (row) => row.jobTitle || "N/A",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Job Title" />,
      cell: ({ row }) => {
        const jobTitle = row.getValue("jobTitle") as string
        return (
          <Badge variant="outline" className="max-w-[150px] truncate">
            {jobTitle}
          </Badge>
        )
      },
      enableColumnFilter: false,
    },
    {
      id: "status",
      accessorKey: "status",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        const variant = getStatusBadgeVariant(status)
        return <Badge variant={variant}>{status}</Badge>
      },
      enableColumnFilter: true,
      filterFn: (row, id, value) => {
        const rowValue = row.getValue(id) as string
        return value.includes(rowValue)
      },
      meta: {
        label: "Status",
        variant: "select",
        options: statusFilterOptions,
      },
    },
   
    {
      id: "interviewType",
      accessorKey: "interviewType",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Type" />,
      cell: ({ row }) => {
        const type = row.getValue("interviewType") as string
        return (
          <div className="flex items-center gap-2">
            <Badge variant={"outline"} className="flex w-fit items-center gap-1">
             {getTypeIcon(type)}
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Badge>
          </div>
        )
      },
      enableColumnFilter: true,
      filterFn: (row, id, value) => {
        const rowValue = row.getValue(id) as string
        return value.includes(rowValue)
      },
      meta: {
        label: "Type",
        variant: "select",
        options: typeFilterOptions,
      },
    },
    {
      id: "candidateName",
      accessorFn: (row) => row.metadata?.candidateName || row.candidateName || "N/A",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Candidate" />,
      cell: ({ row }) => {
        const candidateName = row.getValue("candidateName") as string
        const candidateEmail = row.original.metadata?.candidateEmail || row.original.candidateEmail
        return (
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="font-medium">{candidateName}</div>
              {candidateEmail && <div className="text-sm text-muted-foreground">{candidateEmail}</div>}
            </div>
          </div>
        )
      },
      enableSorting: false,
      enableColumnFilter: false,
    },
    {
      id: "scheduledDateTime",
      accessorFn: (row) => row.scheduledDateTime,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Scheduled Date" />,
      cell: ({ row }) => {
        const scheduledDateTime = row.getValue("scheduledDateTime") as string
        const timezone = row.original.metadata?.timezone || row.original.timezone

        if (!scheduledDateTime) return <span className="text-muted-foreground">Not scheduled</span>

        return (
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="font-medium">{formatDate(scheduledDateTime)}</div>
              {timezone && <div className="text-sm text-muted-foreground">{timezone}</div>}
            </div>
          </div>
        )
      },
      enableSorting: true,
      enableColumnFilter: true,
      meta: {
        label: "Scheduled Date",
        variant: "dateRange",
      },
    },
    // {
    //   id: "createdAt",
    //   accessorKey: "createdAt",
    //   header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
    //   cell: ({ row }) => {
    //     const createdAt = row.getValue("createdAt") as string
    //     return <span className="text-sm text-muted-foreground">{formatDate(createdAt)}</span>
    //   },
    //   enableSorting: true,
    //   enableColumnFilter: false,
    // },
    {
      id: "actions",
      cell: ({ row }) => <InterviewActionCell data={row.original} />,
      enableSorting: false,
      enableColumnFilter: false,
    },
  ]
}

// Export the columns function for backward compatibility
export const columns = createInterviewColumns()
