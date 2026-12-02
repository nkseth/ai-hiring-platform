"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { CANCELLATION_REASONS, CancellationReasonValue } from "@/constants/cancellation-reasons"
import { cancelInterviewAttempt } from "@/lib/actions/interview"
import { useTranslation } from "@/components/providers/i18n-provider"

interface CancelInterviewAttemptPopoverProps {
  attemptId: number
  onSuccess?: () => void
  disabled?: boolean
  children: React.ReactNode
}

export function CancelInterviewAttemptPopover({ 
  attemptId,
  onSuccess,
  disabled, 
  children,
}: CancelInterviewAttemptPopoverProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [selectedReason, setSelectedReason] = useState<CancellationReasonValue | "">("")
  const [customReason, setCustomReason] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleReasonSelect = (reasonValue: CancellationReasonValue) => {
    setSelectedReason(reasonValue)
    if (reasonValue !== "other") {
      setCustomReason("")
    }
  }

  const handleConfirm = async () => {
    if (!selectedReason) {
      toast.error("Please select a cancellation reason")
      return
    }

    if (selectedReason === "other" && !customReason.trim()) {
      toast.error("Please provide a custom reason")
      return
    }

    if (selectedReason === "other" && customReason.trim().length < 10) {
      toast.error("Custom reason must be at least 10 characters")
      return
    }

    setSubmitting(true)
    try {
      let reasonText = ""
      if (selectedReason === "other") {
        reasonText = customReason.trim()
      } else {
        const reason = CANCELLATION_REASONS.find(r => r.value === selectedReason)
        reasonText = reason?.label || ""
      }

      const result = await cancelInterviewAttempt(attemptId, reasonText)
      
      if (result.success) {
        toast.success(result.message || t('interview.cancel.success'))
        // Reset form and close popover on success
        setSelectedReason("")
        setCustomReason("")
        setOpen(false)
        onSuccess?.()
      } else {
        toast.error(result.message || t('interview.cancel.error'))
      }
    } catch (error: any) {
      toast.error(error?.message || t('interview.cancel.errorOccurred'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = () => {
    setSelectedReason("")
    setCustomReason("")
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild disabled={disabled || submitting}>
        {children}
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <div className="p-3 space-y-3">
          <div>
            <h4 className="font-medium text-sm mb-1">Select Cancellation Reason</h4>
          </div>

          {/* Reason Selection */}
          <div className="space-y-1">
            {CANCELLATION_REASONS.map((reason) => (
              <div
                key={reason.value}
                onClick={() => handleReasonSelect(reason.value)}
                className={cn(
                  "flex items-center gap-2 px-2 py-2 rounded cursor-pointer transition-colors text-sm hover:bg-primary/10",
                  selectedReason === reason.value && "bg-muted text-primary"
                )}
              >
                <Check
                  className={cn(
                    "h-3 w-3 flex-shrink-0",
                    selectedReason === reason.value ? "opacity-100" : "opacity-0"
                  )}
                />
                <span className="flex-1 truncate">{reason.label}</span>
              </div>
            ))}
          </div>

          {/* Custom Reason Input - Only show when "Other" is selected */}
          {selectedReason === "other" && (
            <div className="space-y-2">
              <Label htmlFor="custom-reason" className="text-sm">Custom Reason</Label>
              <Textarea
                id="custom-reason"
                placeholder="Please provide a detailed reason..."
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                className="min-h-[60px] text-sm resize-none"
              />
              <p className="text-xs text-muted-foreground">
                {customReason.length}/10 characters minimum
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirm}
              disabled={!selectedReason || submitting}
            >
              {submitting ? "Cancelling..." : "Confirm Cancel"}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
