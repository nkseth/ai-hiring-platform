"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { Calendar as CalendarIcon, LinkIcon, Loader2, X, Plus, Mail } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/components/providers/i18n-provider"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { rescheduleInterviewAttempt } from "@/lib/actions/interview"

const rescheduleSchema = z
  .object({
    startDateTime: z.date({
      required_error: "Please select start date and time",
    }),
    duration: z.number().min(15, "Interview must be at least 15 minutes").max(600, "Interview cannot exceed 10 hours"),
    meetLink: z.string().url("Please enter a valid meeting link"),
    participantEmails: z.array(z.string().email("Invalid email address")).min(0),
    reason: z.string().optional(),
  })
  .refine((data) => {
    if (!data.startDateTime) return false
    return new Date(data.startDateTime) > new Date()
  }, {
    path: ["startDateTime"],
    message: "Interview must be scheduled in the future",
  })

type RescheduleForm = z.infer<typeof rescheduleSchema>

// Helper functions
const calculateEndTime = (startDateTime: Date, durationMinutes: number): string => {
  const endDate = new Date(startDateTime.getTime() + durationMinutes * 60 * 1000)
  return `${endDate.getHours().toString().padStart(2, '0')}:${endDate.getMinutes().toString().padStart(2, '0')}`
}

const formatDuration = (minutes: number): string => {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  
  if (hours === 0) return `${mins} min`
  if (mins === 0) return `${hours} hr`
  return `${hours} hr ${mins} min`
}

const getCurrentDateTime = (): Date => {
  const now = new Date()
  // Round to next 15-minute interval
  const minutes = now.getMinutes()
  const roundedMinutes = Math.ceil(minutes / 15) * 15
  now.setMinutes(roundedMinutes, 0, 0)
  return now
}

interface ManualAttemptRescheduleProps {
  attemptId: number
  existingParticipants?: string[]
  onBack: () => void
  onSuccess: () => void
}

export function ManualAttemptReschedule({ attemptId, existingParticipants = [], onBack, onSuccess }: ManualAttemptRescheduleProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)

  const form = useForm<RescheduleForm>({
    resolver: zodResolver(rescheduleSchema),
    defaultValues: {
      startDateTime: getCurrentDateTime(),
      duration: 60, // 1 hour in minutes
      meetLink: "",
      participantEmails: existingParticipants.length > 0 ? existingParticipants : [],
      reason: "", 
    },
  })

  const addParticipantEmail = () => {
    const emails = form.getValues("participantEmails")
    form.setValue("participantEmails", [...emails, ""])
  }

  const removeParticipantEmail = (index: number) => {
    const emails = form.getValues("participantEmails")
    form.setValue(
      "participantEmails",
      emails.filter((_, i) => i !== index),
    )
  }

  const onSubmit = async (data: RescheduleForm) => {
    setLoading(true)
    try {
      const startDateTime = new Date(data.startDateTime)

      const endDateTime = new Date(startDateTime.getTime() + data.duration * 60 * 1000)

      const rescheduleData = {
        scheduledDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
        meetLink: data.meetLink,
        participantEmails: data.participantEmails.filter((email) => email.trim()),
        reason: data.reason,
      }
      
      const result = await rescheduleInterviewAttempt(attemptId, rescheduleData)
      if (result.success) {
        toast.success(result.message || t('interview.reschedule.success'))
        form.reset()
        onSuccess()
      } else {
        toast.error(result.message || t('interview.reschedule.error'))
      }
    } catch {
      toast.error(t('interview.reschedule.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Start Date & Time and Duration */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <CalendarIcon className="h-4 w-4" />
              {t('interview.reschedule.startDateTime')}
            </div>
            
            {/* Start Date & Time — combined */}
            <FormField
              control={form.control}
              name="startDateTime"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      value={field.value ? format(field.value, "yyyy-MM-dd'T'HH:mm") : ""}
                      onChange={(e) => {
                        const value = e.target.value
                        field.onChange(value ? new Date(value) : undefined)
                      }}
                      min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                      className="w-full"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Duration */}
            <FormField
              control={form.control}
              name="duration"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-sm">{t('interview.reschedule.duration')}</FormLabel>
                    <span className="text-xs font-medium text-muted-foreground">
                      {formatDuration(field.value)}
                    </span>
                  </div>
                  <FormControl>
                    <div className="px-1 pt-1 pb-2">
                      <Slider
                        min={15}
                        max={600}
                        step={15}
                        value={[field.value]}
                        onValueChange={(value) => field.onChange(value[0])}
                        className="w-full"
                      />
                      <div className="flex justify-between text-[11px] text-muted-foreground mt-1.5">
                        <span>15 min</span>
                        <span>10 hrs</span>
                      </div>
                    </div>
                  </FormControl>
                  <FormDescription className="text-xs">
                    {form.watch("startDateTime") && (
                      <>{t('interview.reschedule.endTimeLabel')} {calculateEndTime(form.watch("startDateTime"), field.value)}</>
                    )}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Meeting Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <LinkIcon className="h-4 w-4" />
              {t('interview.reschedule.meetingDetails')}
            </div>
            <FormField
              control={form.control}
              name="meetLink"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input 
                      placeholder={t('interview.reschedule.meetingLinkPlaceholder')} 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('interview.reschedule.reasonOptional')}</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder={t('interview.reschedule.reasonPlaceholder')} 
                      className="min-h-[88px]" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Participants */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Mail className="h-4 w-4" />
              {t('interview.reschedule.participants')}
            </div>
            <div className="space-y-2">
              {form.watch("participantEmails").map((email, index) => (
                <div key={index} className="flex gap-2">
                  <FormField
                    control={form.control}
                    name={`participantEmails.${index}`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input
                            type="email"
                            placeholder={t('interview.reschedule.participantPlaceholder')}
                            className="text-sm"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeParticipantEmail(index)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="ghost"
              onClick={addParticipantEmail}
              className="w-full border border-dashed border-border text-muted-foreground hover:text-foreground"
              size="sm"
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('interview.reschedule.addParticipant')}
            </Button>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="flex-1"
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? t('interview.reschedule.rescheduling') : t('interview.reschedule.rescheduleInterview')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
