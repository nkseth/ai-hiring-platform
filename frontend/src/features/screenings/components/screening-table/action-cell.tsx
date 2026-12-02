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
import { MoreVertical, Calendar, X, ExternalLink, Eye } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Screening } from "@/types/screening"
import { CancelScreeningDialog } from "../cancel-screening-dialog"
import { RescheduleScreeningDialog } from "../reschedule-screening-dialog"
import { useTranslation } from "@/components/providers/i18n-provider"

interface ScreeningActionCellProps {
  data: Screening
  onRefresh?: () => void
}

export const ScreeningActionCell: React.FC<ScreeningActionCellProps> = ({ data, onRefresh }) => {
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [showRescheduleDialog, setShowRescheduleDialog] = useState(false)
  const { t } = useTranslation()

  const handleJoinMeeting = () => {
    const meetLink = data.meetingLink
    if (meetLink) {
      window.open(meetLink, "_blank")
    } else {
      toast.error(t('screenings.toast.noMeetingLink'))
    }
  }

  const handleReschedule = () => {
    setShowRescheduleDialog(true)
  }

  const handleCancel = () => {
    setShowCancelDialog(true)
  }

  const handleViewDetails = () => {
    // Navigate to screening details page - implement as needed
    toast.info(t('screenings.toast.detailsComingSoon'))
  }

  const handleSuccess = () => {
    onRefresh?.()
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">{t('screenings.actions.openMenu')}</span>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>{t('screenings.actions.label')}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={handleViewDetails}>
            <Eye className="mr-2 h-4 w-4" />
            {t('screenings.actions.viewDetails')}
          </DropdownMenuItem>
          
          <DropdownMenuItem 
            onClick={handleReschedule}
            disabled={data.status === "COMPLETED" || data.status === "CANCELLED"}
          >
            <Calendar className="mr-2 h-4 w-4" />
            {t('screenings.actions.reschedule')}
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            onClick={handleCancel}
            className="text-destructive focus:text-destructive"
            disabled={data.status === "COMPLETED" || data.status === "CANCELLED"}
          >
            <X className="mr-2 h-4 w-4" />
            {t('screenings.actions.cancel')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CancelScreeningDialog
        screening={data}
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onSuccess={handleSuccess}
      />

      <RescheduleScreeningDialog
        screening={data}
        open={showRescheduleDialog}
        onOpenChange={setShowRescheduleDialog}
        onSuccess={handleSuccess}
      />
    </>
  )
}