"use client"

import { CalendarDays } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Interview } from "@/types/interview"
import { GoogleReschedule } from "./manage-interview/google-reschedule"
import { MicrosoftReschedule } from "./manage-interview/microsoft-reschedule"
import { ManualReschedule } from "./manage-interview/manual-reschedule"
import { useTranslation } from "@/components/providers/i18n-provider"

interface RescheduleInterviewDialogProps {
  interview: Interview | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function RescheduleInterviewDialog({ 
  interview, 
  open, 
  onOpenChange, 
  onSuccess 
}: RescheduleInterviewDialogProps) {
  const handleClose = () => {
    onOpenChange(false)
  }

  const handleRescheduleSuccess = () => {
    onOpenChange(false)
    onSuccess?.()
  }
 const { t } = useTranslation()
  if (!interview) return null

  const candidateName = interview.metadata?.candidateName || interview.candidateName || 'Unknown'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            {t('interview.rescheduleInterview.title')}
          </DialogTitle>
          <DialogDescription>
            {t('interview.rescheduleInterview.description')} { candidateName }
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          {interview.interviewType === 'google' ? (
            <GoogleReschedule
              interviewId={interview.id}
              existingParticipants={interview.metadata.participantEmails || []}
              onBack={handleClose}
              onSuccess={handleRescheduleSuccess}
            />
          ) : interview.interviewType === 'microsoft' ? (
            <MicrosoftReschedule
              interviewId={interview.id}
              existingParticipants={interview.metadata.participantEmails || []}
              onBack={handleClose}
              onSuccess={handleRescheduleSuccess}
            />
          ) : (
            <ManualReschedule
              interviewId={interview.id}
              existingParticipants={interview.metadata.participantEmails || []}
              onBack={handleClose}
              onSuccess={handleRescheduleSuccess}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
