"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { CalendarIcon, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/components/providers/i18n-provider"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { updateScreening } from "@/lib/actions/screening"
import { Screening, RescheduleScreeningData } from "@/types/screening"
import { cn } from "@/lib/utils"

const createRescheduleSchema = (t: (key: string) => string) => z.object({
  scheduledDate: z.date({
    required_error: t('screenings.reschedule.pickDate'),
  }),
  scheduledTime: z.string().min(1, t('screenings.reschedule.newTimeLabel')),
  reason: z.string().min(10, t('screenings.reschedule.reasonPlaceholder')),
  urgencyLevel: z.enum(['low', 'medium', 'high']).default('medium'),
  suggestedDate: z.string().optional(),
})

type RescheduleFormData = z.infer<ReturnType<typeof createRescheduleSchema>>

interface RescheduleScreeningDialogProps {
  screening: Screening | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

const urgencyOptions = [
  { value: 'low', label: 'screenings.reschedule.urgencyLevels.low' },
  { value: 'medium', label: 'screenings.reschedule.urgencyLevels.medium' },
  { value: 'high', label: 'screenings.reschedule.urgencyLevels.high' },
]

// Helper to get current date/time rounded to next 15 minutes
const getCurrentDateTime = () => {
  const now = new Date()
  const roundedMinutes = Math.ceil(now.getMinutes() / 15) * 15
  now.setMinutes(roundedMinutes, 0, 0)
  return now
}

export function RescheduleScreeningDialog({
  screening,
  open,
  onOpenChange,
  onSuccess
}: RescheduleScreeningDialogProps) {
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation()

  const form = useForm<RescheduleFormData>({
    resolver: zodResolver(createRescheduleSchema(t)),
    defaultValues: {
      scheduledDate: getCurrentDateTime(),
      scheduledTime: format(getCurrentDateTime(), "HH:mm"),
      reason: "",
      urgencyLevel: "medium",
      suggestedDate: "",
    },
  })

  const handleClose = () => {
    form.reset()
    onOpenChange(false)
  }

  const handleRescheduleSuccess = () => {
    handleClose()
    onSuccess?.()
  }

  const onSubmit = async (data: RescheduleFormData) => {
    if (!screening) return

    setLoading(true)
    try {
      // Combine date and time
      const [hours, minutes] = data.scheduledTime.split(':').map(Number)
      const scheduledDateTime = new Date(data.scheduledDate)
      scheduledDateTime.setHours(hours, minutes, 0, 0)

      const rescheduleData: RescheduleScreeningData = {
        scheduledDateTime: scheduledDateTime.toISOString(),
        reason: data.reason,
        urgencyLevel: data.urgencyLevel,
        suggestedDate: data.suggestedDate || undefined,
      }

      const result = await updateScreening(screening.id, rescheduleData)
      
      if (result.success) {
        toast.success(t('screenings.reschedule.success'))
        form.reset()
        handleRescheduleSuccess()
      } else {
        toast.error(result.error || t('screenings.reschedule.errors.failed'))
      }
    } catch (error) {
      toast.error(t('screenings.reschedule.errors.tryAgain'))
    } finally {
      setLoading(false)
    }
  }

  if (!screening) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            {t('screenings.reschedule.title')}
          </DialogTitle>
          <DialogDescription>
            {t('screenings.reschedule.description')} {screening.candidateName}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Current Details */}
            <div className="rounded-lg bg-muted p-4">
              <h4 className="font-medium text-sm mb-2">{t('screenings.reschedule.currentTitle')}</h4>
              <div className="text-sm text-muted-foreground space-y-1">
                <p><strong>{t('screenings.cancel.candidate')}:</strong> {screening.candidateName}</p>
                <p><strong>{t('screenings.cancel.job')}:</strong> {screening.jobTitle}</p>
                <p><strong>{t('screenings.reschedule.currentDate')}:</strong> {
                  screening.scheduledDateTime 
                    ? format(new Date(screening.scheduledDateTime), "PPP 'at' p")
                    : t('screenings.cancel.notScheduled')
                }</p>
              </div>
            </div>

            {/* New Date & Time */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="scheduledDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>{t('screenings.reschedule.newDateLabel')}</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>{t('screenings.reschedule.pickDate')}</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date < new Date() || date < new Date("1900-01-01")
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="scheduledTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('screenings.reschedule.newTimeLabel')}</FormLabel>
                    <FormControl>
                      <Input
                        type="time"
                        {...field}
                        className="block w-full"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Urgency Level */}
            <FormField
              control={form.control}
              name="urgencyLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('screenings.reschedule.urgencyLabel')}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('screenings.reschedule.urgencyPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {urgencyOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {t(option.label)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Suggested Alternative Date */}
            <FormField
              control={form.control}
              name="suggestedDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('screenings.reschedule.alternativeDateLabel')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('screenings.reschedule.alternativeDatePlaceholder')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Reason */}
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('screenings.reschedule.reasonLabel')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('screenings.reschedule.reasonPlaceholder')}
                      className="min-h-[80px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={loading}
              >
                {t('screenings.reschedule.cancelButton')}
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('screenings.reschedule.submitButton')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}