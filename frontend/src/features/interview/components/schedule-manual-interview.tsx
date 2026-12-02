"use client"

import type React from "react"

import { useState } from "react"
import { LinkIcon } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ManualInterview } from "./manual-interview"

interface ScheduleManualInterviewDialogProps {
  candidateId: number
  jobId: number
  children: React.ReactNode
}

export function ScheduleManualInterviewDialog({ candidateId, jobId, children }: ScheduleManualInterviewDialogProps) {
  const [open, setOpen] = useState(false)

  const handleClose = () => {
    setOpen(false)
  }

  const handleSuccess = () => {
    handleClose()
  }

  // Since this is manual-only, we don't need a back function
  const handleBack = () => {
    // No-op or could close the dialog
    handleClose()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="flex h-[85vh] w-full max-w-xl flex-col overflow-y-auto">
        <DialogHeader className="space-y-1">
          <DialogTitle className="flex items-center gap-2 text-foreground text-base">
            <LinkIcon className="h-4 w-4" />
            <span className="text-pretty">Schedule Manual Interview</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Add details, pick a time, and invite participants using your own meeting link
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <ManualInterview 
            candidateId={candidateId} 
            jobId={jobId} 
            onBack={handleBack}
            onSuccess={handleSuccess} 
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
