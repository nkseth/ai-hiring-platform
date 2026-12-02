"use client"

import { useState, useEffect, useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { format } from "date-fns"
import {
  Video,
  Plus,
  X,
  ArrowLeft,
  Calendar,
  Users,
  Loader2,
  Clock,
  ExternalLink,
  AlertCircle,
} from "lucide-react"
import { toast } from "sonner"
import { LocaleLink } from "@/components/locale-link"
import { useTranslation } from "@/components/providers/i18n-provider"

import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Slider } from "@/components/ui/slider"

import { getAvailableGoogleInterviewDates, createGoogleInterview } from "@/lib/actions/interview"

// Helper functions
const calculateEndTime = (startDateTime: Date, durationMinutes: number): string => {
  const endDate = new Date(startDateTime.getTime() + durationMinutes * 60 * 1000)
  return `${endDate.getHours().toString().padStart(2, '0')}:${endDate.getMinutes().toString().padStart(2, '0')}`
}

const getCurrentDateTime = (): Date => {
  const now = new Date()
  const minutes = now.getMinutes()
  const roundedMinutes = Math.ceil(minutes / 15) * 15
  now.setMinutes(roundedMinutes, 0, 0)
  return now
}

const formatDuration = (minutes: number): string => {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  
  if (hours === 0) return `${mins} min`
  if (mins === 0) return `${hours} hr`
  return `${hours} hr ${mins} min`
}

const googleInterviewSchema = z
  .object({
    description: z.string().optional(),
    startDateTime: z.date({
      required_error: "interview.create.validation.selectDate",
    }),
    duration: z.number().min(15, "interview.create.validation.minDuration").max(600, "interview.create.validation.maxDuration"),
    interviewType: z.string().default("technical"),
    participantEmails: z.array(z.string().email("interview.create.validation.emailInvalid")).min(0),
  })
  .refine(
    (data) => {
      if (!data.startDateTime) return false
      return new Date(data.startDateTime) > new Date()
    },
    {
      message: "interview.create.validation.futureTimeRequired",
      path: ["startDateTime"],
    },
  )

type GoogleInterviewFormData = z.infer<typeof googleInterviewSchema>

interface GoogleInterviewProps {
  candidateId: number
  jobId: number
  onBack: () => void
  onSuccess: () => void
}

type InterviewBlock = {
  id: string
  summary?: string
  start: string
  end: string
  description?: string
  attendees?: { email: string; responseStatus?: string }[]
  meetLink?: string
}

type ViewState = "slots" | "create" | "editSlot"



export function GoogleInterview({ candidateId, jobId, onBack, onSuccess }: GoogleInterviewProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [slotsLoading, setSlotsLoading] = useState(true)
  const [availableSlots, setAvailableSlots] = useState<InterviewBlock[]>([])
  const [currentView, setCurrentView] = useState<ViewState>("slots")
  const [error, setError] = useState<string | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<InterviewBlock | null>(null)
  
  const interviewTypes = [
    { value: "technical", label: t("interview.create.interviewTypes.technical") },
    { value: "behavioral", label: t("interview.create.interviewTypes.behavioral") },
    { value: "screening", label: t("interview.create.interviewTypes.screening") },
    { value: "final", label: t("interview.create.interviewTypes.final") },
    { value: "cultural", label: t("interview.create.interviewTypes.cultural") },
    { value: "other", label: t("interview.create.interviewTypes.other") },
  ]

  const form = useForm<GoogleInterviewFormData>({
    resolver: zodResolver(googleInterviewSchema),
    defaultValues: {
      description: "",
      startDateTime: getCurrentDateTime(),
      duration: 60, // 1 hour in minutes
      interviewType: "technical",
      participantEmails: [],
    },
  })

  const loadAvailableSlots = useCallback(async () => {
    setSlotsLoading(true)
    setError(null)
    
    try {
      // Fetch available slots (integration is already verified by parent component)
      const response = await getAvailableGoogleInterviewDates()
      if (response.success) {
        const blocks = response.interviewBlocks || []
        setAvailableSlots(blocks)
      } else {
        setError(response.error || t("interview.create.error.loadSlots"))
      }
    } catch (_err) {
      setError(t("interview.create.error.unexpected"))
    } finally {
      setSlotsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAvailableSlots()
  }, [loadAvailableSlots])

  const onSubmit = async (data: GoogleInterviewFormData) => {
    // ... existing logic unchanged ...
    setLoading(true)
    try {
      let interviewData
      if (selectedSlot) {
        interviewData = {
          candidateId,
          jobId,
          eventId: selectedSlot.id,
          title: selectedSlot.summary || "Google Meet Interview",
          description: selectedSlot.description || "",
          startTime: selectedSlot.start,
          endTime: selectedSlot.end,
          interviewType: data.interviewType,
          participantEmails: data.participantEmails.filter((email) => email.trim()),
        }
      } else {
        const startDateTime = new Date(data.startDateTime)
        const endDateTime = new Date(startDateTime.getTime() + data.duration * 60 * 1000)

        interviewData = {
          candidateId,
          jobId,
          title: "Google Meet Interview",
          description: data.description,
          startTime: startDateTime.toISOString(),
          endTime: endDateTime.toISOString(),
          interviewType: data.interviewType,
          participantEmails: data.participantEmails.filter((email) => email.trim()),
        }
      }
      const response = await createGoogleInterview(interviewData)
      if (response.success) {
        toast.success(t("interview.create.success.google"))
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

  const handleSlotSelect = (slot: InterviewBlock) => {
    // ... existing fill-from-slot logic ...
    setSelectedSlot(slot)

    form.setValue("description", slot.description || "")

    let startDate: Date
    let endDate: Date
    if (slot.start.includes("T")) {
      startDate = new Date(slot.start)
      endDate = new Date(slot.end)
    } else {
      startDate = new Date(slot.start + "T09:00:00")
      endDate = new Date(slot.end + "T10:00:00")
    }

    form.setValue("startDateTime", startDate)
    
    // Calculate duration from start and end times
    const durationMinutes = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60))
    form.setValue("duration", Math.max(15, durationMinutes)) // Ensure minimum 15 minutes
    
    form.setValue("interviewType", "technical")
    form.setValue("participantEmails", slot.attendees?.map((a) => a.email) ?? [])

    setCurrentView("editSlot")
  }

  const formatDateTime = (dateString: string) =>
    new Date(dateString).toLocaleString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

  const SlotsSkeleton = () => (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-md border p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 w-20" />
              <Skeleton className="h-9 w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )

  const EmptyState = () => (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <Button
          onClick={onBack}
          variant="ghost"
          size="icon"
          aria-label={t("interview.create.common.back")}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="sr-only">{t("interview.create.common.back")}</span>
        </Button>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{t("interview.create.google.title")}</h3>
          <p className="text-xs text-muted-foreground">{t("interview.create.google.subtitle")}</p>
        </div>
      </div>
      <div className="text-center py-12">
        <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
        <h3 className="text-base font-semibold mb-1">{t("interview.create.google.noSlots")}</h3>
        <p className="text-sm text-muted-foreground mb-4">{t("interview.create.google.noSlotsDescription")}</p>
        <Button onClick={() => setCurrentView("create")} size="sm">
          <Plus className="mr-2 h-4 w-4" />
          {t("interview.create.common.createNew")}
        </Button>
      </div>
    </div>
  )

  const SlotsList = () => (
    <div className="space-y-3">
      {availableSlots.map((slot) => (
        <div key={slot.id} className="rounded-md border p-4 hover:bg-muted/50 transition">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-start gap-3">
                <Video className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div className="space-y-1 ">
                  <h4 className="font-medium text-sm text-foreground truncate">{slot.summary || "Interview block"}</h4>
                  <div className="text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5" />
                      <span className="truncate">{formatDateTime(slot.start)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span className="truncate">{formatDateTime(slot.end)}</span>
                    </div>
                  </div>
                  {slot.description && <p className="text-xs text-muted-foreground line-clamp-2">{slot.description}</p>}
                </div>
              </div>

              {slot.attendees && slot.attendees.length > 0 && (
                <div className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  <div className="flex flex-wrap gap-1">
                    {slot.attendees.slice(0, 3).map((attendee, index) => (
                      <Badge key={index} variant="secondary" className="text-[10px]">
                        {attendee.email}
                      </Badge>
                    ))}
                    {slot.attendees.length > 3 && (
                      <Badge variant="secondary" className="text-[10px]">
                        +{slot.attendees.length - 3} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              {slot.meetLink && (
                <div className="flex items-center gap-2">
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                  <a
                    href={slot.meetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline"
                  >
                    Meet link
                  </a>
                </div>
              )}
            </div>

            <div className="flex gap-2 flex-shrink-0">
              <Button size="sm" onClick={() => handleSlotSelect(slot)} className="w-full sm:w-auto">
                <Calendar className="mr-2 h-4 w-4" />
                Select slot
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )

  const renderAvailableSlots = () => (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <Button
          onClick={onBack}
          variant="ghost"
          size="icon"
          aria-label={t("interview.create.common.back")}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="sr-only">{t("interview.create.common.back")}</span>
        </Button>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{t("interview.create.google.title")}</h3>
          <p className="text-xs text-muted-foreground">{t("interview.create.google.subtitle")}</p>
        </div>
        <div className="flex-1" />
        <Button onClick={() => setCurrentView("create")} className="hidden sm:inline-flex" variant="outline" size="sm">
          <Plus className="mr-2 h-4 w-4" />
          {t("interview.create.common.new")}
        </Button>
      </div>

      {slotsLoading ? <SlotsSkeleton /> : <SlotsList />}

      <div className="sm:hidden">
        <Button onClick={() => setCurrentView("create")} variant="outline" className="w-full" size="sm">
          <Plus className="mr-2 h-4 w-4" />
          {t("interview.create.common.createNew")}
        </Button>
      </div>
    </div>
  )

  const renderEditSlot = () => (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <Button
          type="button"
          onClick={() => setCurrentView("slots")}
          variant="ghost"
          size="icon"
          aria-label={t("interview.create.common.backToSlots")}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="sr-only">{t("interview.create.common.backToSlots")}</span>
        </Button>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{t("interview.create.google.addParticipants")}</h3>
          <p className="text-xs text-muted-foreground">{t("interview.create.google.detailsFixed")}</p>
        </div>
      </div>

      {selectedSlot && (
        <div className="rounded-md border p-3 bg-muted/30">
          <div className="flex items-center gap-3">
            <Video className="h-4 w-4 text-muted-foreground" />
            <div className="min-w-0">
              <h4 className="text-sm font-medium text-foreground truncate">
                {selectedSlot.summary || "Interview block"}
              </h4>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(selectedSlot.start)} — {formatDateTime(selectedSlot.end)}
              </p>
            </div>
          </div>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <section className="space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("interview.create.common.details")}</h4>
            <FormField
              control={form.control}
              name="interviewType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">{t("interview.create.common.type")}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t("interview.create.common.typePlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="z-[100]">
                      {interviewTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </section>

          <Separator />

          <section className="space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("interview.create.common.participants")}</h4>
            <div className="space-y-3">
              {form.watch("participantEmails").map((email, index) => (
                <div key={index} className="flex gap-2">
                  <FormField
                    control={form.control}
                    name={`participantEmails.${index}`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input type="email" placeholder={t("interview.create.common.participantPlaceholder")} className="text-sm" {...field} />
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
                    aria-label={t("interview.create.common.removeParticipant")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                    <span className="sr-only">{t("interview.create.common.removeParticipant")}</span>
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
                {t("interview.create.common.addParticipant")}
              </Button>
            </div>
          </section>

          <div className="flex justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCurrentView("slots")}
              disabled={loading}
              size="sm"
              className="text-muted-foreground hover:text-foreground"
            >
              {t("interview.create.common.cancel")}
            </Button>
            <Button type="submit" disabled={loading} size="sm">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("interview.create.common.creating")}
                </>
              ) : (
                <>
                  <Video className="mr-2 h-4 w-4" />
                  {t("interview.create.common.schedule")}
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )

  const renderCreateNew = () => (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <Button
          type="button"
          onClick={() => setCurrentView("slots")}
          variant="ghost"
          size="icon"
          aria-label={t("interview.create.common.backToSlots")}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="sr-only">{t("interview.create.common.backToSlots")}</span>
        </Button>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{t("interview.create.google.newTitle")}</h3>
          <p className="text-xs text-muted-foreground">{t("interview.create.google.newSubtitle")}</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Details */}
          <section className="space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("interview.create.common.details")}</h4>
            <div className="grid grid-cols-1 gap-4">
              <FormField
                control={form.control}
                name="interviewType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">{t("interview.create.common.type")}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="text-sm">
                          <SelectValue placeholder={t("interview.create.common.typePlaceholder")} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {interviewTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Start Date & Time */}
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

            {/* Duration */}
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

          {/* Participants */}
          <section className="space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Participants</h4>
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
              onClick={() => setCurrentView("slots")}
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
                  <Video className="mr-2 h-4 w-4" />
                  Schedule
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )

  if (error) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2">
          <Button
            onClick={onBack}
            variant="ghost"
            size="icon"
            aria-label={t("interview.create.common.back")}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">{t("interview.create.common.back")}</span>
          </Button>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">{t("interview.create.google.errorTitle")}</h3>
            <p className="text-xs text-muted-foreground">{t("interview.create.google.subtitle")}</p>
          </div>
        </div>

        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>

        <div className="flex gap-2">
          {error?.includes("Google account not connected") ? (
            <LocaleLink href="/dashboard/integrations">
              <Button size="sm">
                <ExternalLink className="mr-2 h-4 w-4" />
                {t("interview.create.common.connectCalendar")}
              </Button>
            </LocaleLink>
          ) : (
            <Button onClick={loadAvailableSlots} variant="outline" size="sm">
              {t("interview.create.common.retry")}
            </Button>
          )}
          <Button onClick={() => setCurrentView("create")} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            {t("interview.create.common.createNew")}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {slotsLoading && currentView === "slots" ? (
        <>
          <div className="flex items-start gap-2">
            <Button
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
              <h3 className="text-sm font-semibold">Loading Google Calendar slots…</h3>
              <p className="text-xs text-muted-foreground">Fetching available interview slots</p>
            </div>
          </div>
          <SlotsSkeleton />
        </>
      ) : (
        <>
          {currentView === "slots" && (availableSlots.length > 0 ? renderAvailableSlots() : <EmptyState />)}
          {currentView === "create" && renderCreateNew()}
          {currentView === "editSlot" && renderEditSlot()}
        </>
      )}
    </div>
  )
}
