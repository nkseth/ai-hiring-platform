"use client"

import type React from "react"
import { useState, useMemo } from "react"
import { useTranslation } from "@/components/providers/i18n-provider"
import { CalendarIcon, LinkIcon } from "lucide-react"
import Image from "next/image"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ManualReschedule } from "./manual-reschedule"
import { GoogleReschedule } from "./google-reschedule"
import { MicrosoftReschedule } from "./microsoft-reschedule"

interface RescheduleInterviewDialogProps {
  interviewId: number
  interviewType: "manual" | "google" | "microsoft"
  existingParticipants?: string[]
  children: React.ReactNode
}

export function RescheduleInterviewDialog({ interviewId, interviewType, existingParticipants = [], children }: RescheduleInterviewDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  const handleClose = () => {
    setOpen(false)
  }

  const handleSuccess = () => {
    handleClose()
  }

  const handleBack = () => {
    // For reschedule, we just close the dialog since there's no multi-step flow
    handleClose()
  }

  const heading = useMemo(() => {
    switch (interviewType) {
      case "manual":
        return t('interview.reschedule.manual.title')
      case "google":
        return t('interview.reschedule.google.title')
      case "microsoft":
        return t('interview.reschedule.microsoft.title')
      default:
        return t('interview.reschedule.rescheduleInterview')
    }
  }, [interviewType, t])

  const headingIcon = useMemo(() => {
    switch (interviewType) {
      case "google":
        return (
          <Image
            src="/icons/google-meet.svg"
            alt="Google Meet"
            width={16}
            height={16}
            className="h-4 w-4"
          />
        )
      case "microsoft":
        return (
          <Image
            src="/icons/microsoft-teams.svg"
            alt="Microsoft Teams"
            width={16}
            height={16}
            className="h-4 w-4"
          />
        )
      case "manual":
        return (
          <LinkIcon className="h-4 w-4" />
        )
      default:
        return (
          <CalendarIcon className="h-4 w-4" />
        )
    }
  }, [interviewType])

  const renderSelectedComponent = () => {
    switch (interviewType) {
      case "manual":
        return <ManualReschedule interviewId={interviewId} existingParticipants={existingParticipants} onBack={handleBack} onSuccess={handleSuccess} />
      case "google":
        return <GoogleReschedule interviewId={interviewId} existingParticipants={existingParticipants} onBack={handleBack} onSuccess={handleSuccess} />
      case "microsoft":
        return <MicrosoftReschedule interviewId={interviewId} existingParticipants={existingParticipants} onBack={handleBack} onSuccess={handleSuccess} />
      default:
        return <div className="text-center py-8 text-muted-foreground">{t('interview.reschedule.unsupportedType')}</div>
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="flex h-[85vh] max-w-2xl flex-col overflow-y-auto">
        <DialogHeader className="space-y-1 pb-4">
          <DialogTitle className="flex items-center gap-2 text-foreground text-lg">
            {headingIcon}
            <span className="text-pretty">{heading}</span>
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {t('interview.reschedule.manual.description')}
          </DialogDescription>
        </DialogHeader>

        <div className=" py-2">
          {renderSelectedComponent()}
        </div>
      </DialogContent>
    </Dialog>
  )
}
