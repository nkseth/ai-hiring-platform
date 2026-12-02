'use client'
import { useState } from "react"
import { ViewInterviewDialog } from "./view-interview-dialog"
import { Button } from "@/components/ui/button"
import { Interview } from "@/types/interview"
// Component for the interview title cell with dialog
export const InterviewTitleCell = ({ interview, title }: { interview: Interview, title: string }) => {
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  
  return (
    <>
      <Button
        variant="link"
        className="h-auto p-0 font-medium text-left justify-start text-foreground"
        onClick={() => setViewDialogOpen(true)}
      >
        {title}
      </Button>
      <ViewInterviewDialog
        interview={interview}
        open={viewDialogOpen}
        onOpenChange={setViewDialogOpen}
      />
    </>
  )
}