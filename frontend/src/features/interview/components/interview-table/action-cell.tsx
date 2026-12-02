"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreVertical, Calendar, X, ExternalLink } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Interview } from "@/types/interview"
import { CancelInterviewDialog } from "../cancel-interview-dialog"
import { RescheduleInterviewDialog } from "../reschedule-interview-dialog"

interface InterviewActionCellProps {
  data: Interview
  onRefresh?: () => void
}

export const InterviewActionCell: React.FC<InterviewActionCellProps> = ({ data, onRefresh }) => {
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [showRescheduleDialog, setShowRescheduleDialog] = useState(false)

  const handleJoinMeeting = () => {
    const meetLink = data.metadata?.meetLink
    if (meetLink) {
      window.open(meetLink, "_blank")
    } else {
      toast.error("No meeting link available")
    }
  }

  const handleReschedule = () => {
    setShowRescheduleDialog(true)
  }

  const handleCancel = () => {
    setShowCancelDialog(true)
  }

  const handleSuccess = () => {
    onRefresh?.()
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {data.metadata?.meetLink && (
            <DropdownMenuItem onClick={handleJoinMeeting}>
              <ExternalLink className="mr-2 h-4 w-4" />
              Join Meeting
            </DropdownMenuItem>
          )}
          <DropdownMenuItem 
            onClick={handleReschedule}
            disabled={data.status === "COMPLETED" || data.status === "CANCELLED"}
          >
            <Calendar className="mr-2 h-4 w-4" />
            Reschedule
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleCancel}
            className="text-destructive focus:text-destructive"
            disabled={data.status === "COMPLETED" || data.status === "CANCELLED"}
          >
            <X className="mr-2 h-4 w-4" />
            Cancel
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CancelInterviewDialog
        interview={data}
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onSuccess={handleSuccess}
      />

      <RescheduleInterviewDialog
        interview={data}
        open={showRescheduleDialog}
        onOpenChange={setShowRescheduleDialog}
        onSuccess={handleSuccess}
      />
    </>
  )
}
