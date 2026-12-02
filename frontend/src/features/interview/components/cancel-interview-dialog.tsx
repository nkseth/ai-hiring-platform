"use client"

import { useState } from "react"
import { AlertTriangle } from "lucide-react"
import { useTranslation } from "@/components/providers/i18n-provider"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { Interview } from "@/types/interview"
import { 
  cancelManualInterview, 
  cancelGoogleInterview, 
  cancelMicrosoftInterview 
} from "@/lib/actions/interview"
import { CANCELLATION_REASONS } from "@/constants/cancellation-reasons"

interface CancelInterviewDialogProps {
  interview: Interview | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function CancelInterviewDialog({ 
  interview, 
  open, 
  onOpenChange, 
  onSuccess 
}: CancelInterviewDialogProps) {
  const { t } = useTranslation()
  const [selectedReason, setSelectedReason] = useState('')
  const [customReason, setCustomReason] = useState('')
  const [isCanceling, setIsCanceling] = useState(false)

  const handleCancel = async () => {
    if (!interview) return

    // Get the actual reason text
    let reasonText = ""
    if (selectedReason === 'other') {
      if (!customReason.trim()) {
        toast.error(t('interview.cancel.reasonRequired'))
        return
      }
      reasonText = customReason
    } else {
      if (!selectedReason) {
        toast.error(t('interview.cancel.reasonRequired'))
        return
      }
      const selected = CANCELLATION_REASONS.find(r => r.value === selectedReason)
      reasonText = selected ? t(`interview.cancel.reasons.${selectedReason}`) : selectedReason
    }

    try {
      setIsCanceling(true)
      let response

      if (interview.interviewType === 'google') {
        response = await cancelGoogleInterview(interview.id, reasonText)
      } else if (interview.interviewType === 'microsoft') {
        response = await cancelMicrosoftInterview(interview.id, reasonText)
      } else {
        response = await cancelManualInterview(interview.id, reasonText)
      }

      if (response.success) {
        toast.success(t('interview.cancel.success'))
        setSelectedReason('')
        setCustomReason('')
        onOpenChange(false)
        onSuccess?.()
      } else {
        toast.error(response.message || t('interview.cancel.error'))
      }
    } catch (error) {
      toast.error(t('interview.cancel.errorOccurred'))
    } finally {
      setIsCanceling(false)
    }
  }

  const handleClose = () => {
    setSelectedReason('')
    setCustomReason('')
    onOpenChange(false)
  }

  if (!interview) return null

  const candidateName = interview.metadata?.candidateName || interview.candidateName || 'Unknown'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            {t('interview.cancel.title')}
          </DialogTitle>
          <DialogDescription>
            {t('interview.cancel.description').replace('{candidateName}', candidateName)}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Cancellation Reason Select */}
          <div className="space-y-2">
            <Label htmlFor="reason-select">{t('interview.cancel.reasonLabel')}</Label>
            <Select value={selectedReason} onValueChange={setSelectedReason}>
              <SelectTrigger id="reason-select">
                <SelectValue placeholder={t('interview.cancel.reasonSelectPlaceholder')}>
                  {selectedReason && (
                    <span>
                      {t(`interview.cancel.reasons.${selectedReason}`)}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CANCELLATION_REASONS.map((reason) => (
                  <SelectItem key={reason.value} value={reason.value} className="py-3">
                    <div className="flex flex-col gap-1 text-left">
                      <span className="font-medium">
                        {t(`interview.cancel.reasons.${reason.value}`)}
                      </span>
                      <span className="text-xs text-muted-foreground leading-relaxed">
                        {t(`interview.cancel.reasonDescriptions.${reason.value}`)}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedReason && (
              <p className="text-sm text-muted-foreground">
                {t(`interview.cancel.reasonDescriptions.${selectedReason}`)}
              </p>
            )}
          </div>

          {/* Custom Reason - Only show when "Other" is selected */}
          {selectedReason === 'other' && (
            <div className="space-y-2">
              <Label htmlFor="custom-reason">{t('interview.cancel.customReasonLabel')}</Label>
              <Textarea
                id="custom-reason"
                placeholder={t('interview.cancel.customReasonPlaceholder')}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
          )}

          {/* Warning */}
          <div className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-destructive">
                {t('interview.cancel.warningTitle')}
              </p>
              <p className="text-sm text-muted-foreground">
                {t('interview.cancel.warningMessage')}
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isCanceling}>
            {t('interview.cancel.keepInterview')}
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleCancel} 
            disabled={isCanceling || !selectedReason || (selectedReason === 'other' && !customReason.trim())}
          >
            {isCanceling ? t('interview.cancel.cancelling') : t('interview.cancel.cancelInterview')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
