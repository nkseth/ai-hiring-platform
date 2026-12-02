"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { AlertTriangle, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from '@/components/providers/i18n-provider'

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cancelScreening } from "@/lib/actions/screening"
import { Screening, CancelScreeningData } from "@/types/screening"
import { CANCELLATION_REASONS } from "@/constants/cancellation-reasons"

const cancelSchema = z.object({
  reasonType: z.string().min(1, "Please select a cancellation reason."),
  customReason: z.string().optional(),
}).refine((data) => {
  if (data.reasonType === "other") {
    return data.customReason && data.customReason.length >= 10;
  }
  return true;
}, {
  message: "Custom reason must be at least 10 characters when 'Other' is selected.",
  path: ["customReason"],
})

type CancelFormData = z.infer<typeof cancelSchema>

interface CancelScreeningDialogProps {
  screening: Screening | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function CancelScreeningDialog({
  screening,
  open,
  onOpenChange,
  onSuccess
}: CancelScreeningDialogProps) {
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation()

  const cancelSchema = z.object({
    reasonType: z.string().min(1, t('screenings.cancel.validationErrors.selectReason')),
    customReason: z.string().optional(),
  }).refine((data) => {
    if (data.reasonType === "other") {
      return data.customReason && data.customReason.length >= 10;
    }
    return true;
  }, {
    message: t('screenings.cancel.validationErrors.customReasonRequired'),
    path: ["customReason"],
  })

  type CancelFormData = z.infer<typeof cancelSchema>

  const form = useForm<CancelFormData>({
    resolver: zodResolver(cancelSchema),
    defaultValues: {
      reasonType: "",
      customReason: "",
    },
  })

  const watchReasonType = form.watch("reasonType")

  const handleClose = () => {
    form.reset()
    onOpenChange(false)
  }

  const handleCancelSuccess = () => {
    handleClose()
    onSuccess?.()
  }

  const onSubmit = async (data: CancelFormData) => {
    if (!screening) {
      toast.error(t('screenings.cancel.errors.missingData'))
      return
    }

    if (!screening.id) {
      toast.error(t('screenings.cancel.errors.missingId'))
      return
    }

    setLoading(true)
    try {
      // Get the actual reason text
      let reasonText = "";
      if (data.reasonType === "other") {
        reasonText = data.customReason || "";
      } else {
        const selectedReason = CANCELLATION_REASONS.find(r => r.value === data.reasonType);
        reasonText = selectedReason?.label || "";
      }

      const cancelData: CancelScreeningData = {
        reason: reasonText,
      }

      const result = await cancelScreening(screening.id, cancelData)
      
      if (result.success) {
        toast.success(t('screenings.cancel.success'))
        form.reset()
        handleCancelSuccess()
      } else {
        toast.error(result.error || t('screenings.cancel.errors.failed'))
      }
    } catch (error) {
      toast.error(t('screenings.cancel.errors.tryAgain'))
    } finally {
      setLoading(false)
    }
  }

  if (!screening) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            {t('screenings.cancel.title')}
          </DialogTitle>
          <DialogDescription>
            {t('screenings.cancel.description')}
          </DialogDescription>
        </DialogHeader>

        {/* Screening Details */}
        <div className="rounded-lg bg-muted p-4">
          <h4 className="font-medium text-sm mb-2">{t('screenings.cancel.detailsTitle')}</h4>
          <div className="text-sm text-muted-foreground space-y-1">
            <p><strong>{t('screenings.cancel.candidate')}:</strong> {screening.candidateName}</p>
            <p><strong>{t('screenings.cancel.email')}:</strong> {screening.candidateEmail}</p>
            <p><strong>{t('screenings.cancel.job')}:</strong> {screening.jobTitle}</p>
            <p><strong>{t('screenings.cancel.scheduled')}:</strong> {
              screening.scheduledDateTime 
                ? format(new Date(screening.scheduledDateTime), "PPP 'at' p")
                : t('screenings.cancel.notScheduled')
            }</p>
            <p><strong>{t('screenings.cancel.type')}:</strong> {screening.type ? screening.type.replace('_', ' ') : t('screenings.cancel.unknownType')}</p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Cancellation Reason Type */}
            <FormField
              control={form.control}
              name="reasonType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('screenings.cancel.reasonLabel')} *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('screenings.cancel.reasonPlaceholder')}>
                          {field.value && (
                            <span>
                              {CANCELLATION_REASONS.find(r => r.value === field.value)?.label}
                            </span>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CANCELLATION_REASONS.map((reason) => (
                        <SelectItem key={reason.value} value={reason.value} className="py-3">
                          <div className="flex flex-col gap-1 text-left">
                            <span className="font-medium">{reason.label}</span>
                            <span className="text-xs text-muted-foreground leading-relaxed">
                              {reason.description}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {field.value && (
                    <p className="text-sm text-muted-foreground">
                      {CANCELLATION_REASONS.find(r => r.value === field.value)?.description}
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Custom Reason - Only show when "Other" is selected */}
            {watchReasonType === "other" && (
              <FormField
                control={form.control}
                name="customReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('screenings.cancel.customReasonLabel')} *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t('screenings.cancel.customReasonPlaceholder')}
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Warning */}
            <div className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-destructive">
                  {t('screenings.cancel.warningTitle')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t('screenings.cancel.warningMessage')}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={loading}
              >
                {t('screenings.cancel.cancelButton')}
              </Button>
              <Button 
                type="submit" 
                variant="destructive" 
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('screenings.cancel.submitButton')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}