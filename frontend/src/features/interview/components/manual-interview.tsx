"use client"

import { useTranslation } from "@/components/providers/i18n-provider"
import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import { ArrowLeft, Calendar, Loader2, Plus, X } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { createManualInterview } from "@/lib/actions/interview"

const manualInterviewSchema = z
  .object({
    title: z.string().min(1, "Interview title is required").max(100, "Title is too long"),
    description: z.string().optional(),
    startDateTime: z.date({
      required_error: "Please select start date and time",
    }),
    duration: z.number().min(15, "Interview must be at least 15 minutes").max(600, "Interview cannot exceed 10 hours"),
    meetLink: z.string().url("Please enter a valid URL").min(1, "Meeting link is required"),
    interviewType: z.string().default("technical"),
    participantEmails: z.array(z.string().email("Invalid email address")).min(0),
  })
  .refine(
    (data) => {
      if (!data.startDateTime) return false
      return new Date(data.startDateTime) > new Date()
    },
    {
      message: "Interview must be scheduled in the future",
      path: ["startDateTime"],
    },
  )

type ManualInterviewFormData = z.infer<typeof manualInterviewSchema>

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

interface ManualInterviewProps {
  candidateId: number
  jobId: number
  onBack: () => void
  onSuccess: () => void
}

export function ManualInterview({ candidateId, jobId, onBack, onSuccess }: ManualInterviewProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  
  const interviewTypes = [
    { value: "technical", label: t("interview.create.interviewTypes.technical") },
    { value: "behavioral", label: t("interview.create.interviewTypes.behavioral") },
    { value: "screening", label: t("interview.create.interviewTypes.screening") },
    { value: "final", label: t("interview.create.interviewTypes.final") },
    { value: "cultural", label: t("interview.create.interviewTypes.cultural") },
    { value: "other", label: t("interview.create.interviewTypes.other") },
  ]

  const form = useForm<ManualInterviewFormData>({
    resolver: zodResolver(manualInterviewSchema),
    defaultValues: {
      title: "Interview Session",
      description: "",
      startDateTime: getCurrentDateTime(),
      duration: 60, // 1 hour in minutes
      meetLink: "",
      interviewType: "technical",
      participantEmails: [],
    },
  })

  const onSubmit = async (data: ManualInterviewFormData) => {
    setLoading(true)

    try {
      const startDateTime = new Date(data.startDateTime)

      const interviewData = {
        candidateId,
        jobId,
        title: data.title,
        description: data.description,
        scheduledDateTime: startDateTime.toISOString(),
        duration: data.duration,
        meetLink: data.meetLink,
        interviewType: data.interviewType,
        participantEmails: data.participantEmails.filter((email) => email.trim()),
      }
      
      const response = await createManualInterview(interviewData)

      if (response.success) {
        toast.success(t("interview.create.success.manual"))
        onSuccess()
      } else {
        toast.error(response.error || t("interview.create.error.default"))
      }
    } catch (error: any) {
      toast.error(error.message || t("interview.create.error.default"))
    } finally {
      setLoading(false)
    }
  }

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

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <Button
          type="button"
          onClick={onBack}
          variant="ghost"
          size="icon"
          aria-label="Back"
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="sr-only">Back</span>
        </Button>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">Manual interview</h3>
          <p className="text-xs text-muted-foreground">Create an interview with your own meeting link</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Details */}
          <section className="space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Details</h4>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Title */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Interview title" className="text-sm" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {/* Type */}
              <FormField
                control={form.control}
                name="interviewType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="text-sm">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {interviewTypes.map((t) => (
                          <SelectItem key={t.value} value={t.value}>
                            {t.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Start Date & Time — combined */}
            <FormField
              control={form.control}
              name="startDateTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">Start Date & Time</FormLabel>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      value={field.value ? format(field.value, "yyyy-MM-dd'T'HH:mm") : ""}
                      onChange={(e) => {
                        const value = e.target.value
                        field.onChange(value ? new Date(value) : undefined)
                      }}
                      min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                      className="w-full text-sm"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-sm">Duration</FormLabel>
                      <span className="text-xs text-muted-foreground">
                        {formatDuration(field.value)}
                      </span>
                    </div>
                    <FormControl>
                      <div className="px-3 py-2">
                        <Slider
                          min={15}
                          max={600}
                          step={15}
                          value={[field.value]}
                          onValueChange={(value) => field.onChange(value[0])}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-muted-foreground mt-2">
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

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">Description</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Agenda, notes…" className="min-h-[88px] text-sm" {...field} />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Add any additional notes or agenda for the interview
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </section>

          <Separator />

          {/* Meeting link */}
          <section className="space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Meeting</h4>
            <FormField
              control={form.control}
              name="meetLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">Link</FormLabel>
                  <FormControl>
                    <Input placeholder="https://meet.example.com/your-meeting-link" className="text-sm" {...field} />
                  </FormControl>
                  <FormDescription className="text-xs text-muted-foreground">
                    Provide the meeting link (Zoom, Teams, Google Meet)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </section>

          <Separator />

          {/* Participants */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Participants</h4>
            </div>

            <div className="space-y-3">
              {form.watch("participantEmails").map((email, index) => (
                <div key={index} className="flex gap-2">
                  <FormField
                    control={form.control}
                    name={`participantEmails.${index}`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input type="email" placeholder="participant@example.com" className="text-sm" {...field} />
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
                    aria-label="Remove participant"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                    <span className="sr-only">Remove</span>
                  </Button>
                </div>
              ))}

              <Button
                type="button"
                variant="ghost"
                onClick={addParticipantEmail}
                className="w-full text-muted-foreground hover:text-foreground border border-dashed border-border"
                size="sm"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add participant
              </Button>
            </div>
          </section>

          <div className="flex justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onBack}
              disabled={loading}
              size="sm"
              className="text-muted-foreground hover:text-foreground"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} size="sm">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Calendar className="mr-2 h-4 w-4" />
                  Schedule
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
