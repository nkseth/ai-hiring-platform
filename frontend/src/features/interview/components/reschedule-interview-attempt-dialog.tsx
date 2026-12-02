"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { Calendar as CalendarIcon, LinkIcon, Loader2, X, Plus, Mail, Info } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/components/providers/i18n-provider"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { Alert, AlertDescription } from "@/components/ui/alert"
import { rescheduleInterviewAttempt } from "@/lib/actions/interview"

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

const rescheduleSchema = z
  .object({
    startDateTime: z.date({
      required_error: "Please select a date and time",
    }),
    duration: z.number().min(15, "Interview must be at least 15 minutes").max(600, "Interview cannot exceed 10 hours"),
    meetLink: z.string().url("Please enter a valid meeting link").optional().or(z.literal('')),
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

interface RescheduleInterviewAttemptDialogProps {
  attemptId: number | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function RescheduleInterviewAttemptDialog({ 
  attemptId,
  open, 
  onOpenChange, 
  onSuccess 
}: RescheduleInterviewAttemptDialogProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)

  const form = useForm<RescheduleForm>({
    resolver: zodResolver(rescheduleSchema),
    defaultValues: {
      startDateTime: getCurrentDateTime(),
      duration: 60,
      meetLink: "",
      participantEmails: [],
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
    if (!attemptId) return
    
    setLoading(true)
    try {
      const startDateTime = new Date(data.startDateTime)

      const endDateTime = new Date(startDateTime.getTime() + data.duration * 60 * 1000)

      const rescheduleData: any = {
        scheduledDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
        participantEmails: data.participantEmails.filter((email) => email.trim()),
        reason: data.reason,
      }

      // Only include meetLink if it's provided
      if (data.meetLink && data.meetLink.trim()) {
        rescheduleData.meetLink = data.meetLink.trim()
      }
      
      const result = await rescheduleInterviewAttempt(attemptId, rescheduleData)
      if (result.success) {
        toast.success(result.message || t('interview.reschedule.success'))
        form.reset()
        onOpenChange(false)
        onSuccess?.()
      } else {
        toast.error(result.message || t('interview.reschedule.error'))
      }
    } catch (error: any) {
      toast.error(error?.message || t('interview.reschedule.error'))
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    form.reset()
    onOpenChange(false)
  }

  if (!attemptId) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            {t('interview.rescheduleInterview.title')}
          </DialogTitle>
          <DialogDescription>
            {t('interview.rescheduleInterview.description')}
          </DialogDescription>
        </DialogHeader>
        
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            This will update the interview date and time. For calendar-integrated interviews (Google/Microsoft), 
            the system will automatically update the calendar event and notify all participants.
          </AlertDescription>
        </Alert>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Start Date & Time and Duration */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CalendarIcon className="h-4 w-4" />
                New Schedule
              </div>
              
              <FormField
                control={form.control}
                name="startDateTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">Date & Time</FormLabel>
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
                      <FormLabel className="text-sm">Duration</FormLabel>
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
                        <>End time: {calculateEndTime(form.watch("startDateTime"), field.value)}</>
                      )}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Meeting Link (Optional) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <LinkIcon className="h-4 w-4" />
                Meeting Details (Optional)
              </div>
              <FormField
                control={form.control}
                name="meetLink"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input 
                        placeholder="https://meet.google.com/xxx or https://teams.microsoft.com/xxx" 
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      For calendar-integrated interviews, this will be updated automatically if left empty
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Participants (Optional) */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Mail className="h-4 w-4" />
                Additional Participants (Optional)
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
                              placeholder="participant@example.com"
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
                Add Participant Email
              </Button>
            </div>

            {/* Reason */}
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason for Rescheduling (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="e.g., Conflict with another meeting" 
                      className="min-h-20" 
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    This will be included in the notification to participants
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loading ? 'Rescheduling...' : 'Reschedule Interview'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
