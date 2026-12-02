"use client"

import type React from "react"

import { useState, useMemo, useEffect } from "react"
import { Calendar, CalendarIcon, ChevronRight, LinkIcon, ExternalLink } from "lucide-react"
import Image from "next/image"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { LocaleLink } from "@/components/locale-link"
import { useTranslation } from "@/components/providers/i18n-provider"
import { ManualInterview } from "./manual-interview"
import { GoogleInterview } from "./google-interview"
import { MicrosoftInterview } from "./microsoft-interview"
import { checkIntegrationStatus } from "@/lib/actions/integration"


type InterviewType = "manual" | "google" | "microsoft" | null

interface ScheduleInterviewDialogProps {
  candidateId: number
  jobId: number
  children: React.ReactNode
  onSuccess?: () => void
}

export function ScheduleInterviewDialog({ candidateId, jobId, children, onSuccess: onSuccessProp }: ScheduleInterviewDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [selectedType, setSelectedType] = useState<InterviewType>(null)
  const [loading, setLoading] = useState(true)
  const [isGoogleConnected, setIsGoogleConnected] = useState(false)
  const [isMicrosoftConnected, setIsMicrosoftConnected] = useState(false)

  const interviewTypeOptions = useMemo(() => [
    {
      value: "manual" as const,
      label: t('interview.schedule.platforms.manual.label'),
      description: t('interview.schedule.platforms.manual.description'),
      renderIcon: () => (
        <LinkIcon className="h-5 w-5" />
      ),
    },
    {
      value: "google" as const,
      label: t('interview.schedule.platforms.google.label'),
      description: t('interview.schedule.platforms.google.description'),
      renderIcon: () => (
        <Image
          src="/icons/google-meet.svg"
          alt="Google Meet"
          width={20}
          height={20}
          className="h-5 w-5"
        />
      ),
    },
    {
      value: "microsoft" as const,
      label: t('interview.schedule.platforms.microsoft.label'),
      description: t('interview.schedule.platforms.microsoft.description'),
      renderIcon: () => (
        <Image
          src="/icons/microsoft-teams.svg"
          alt="Microsoft Teams"
          width={20}
          height={20}
          className="h-5 w-5"
        />
      ),
    },
  ], [])

  useEffect(() => {
    if (open) {
      loadIntegrationStatus()
    }
  }, [open])

  const loadIntegrationStatus = async () => {
    setLoading(true)
    try {
      const response = await checkIntegrationStatus()
      
      if (!response.error && response.data) {
        const googleConnected = response.data.connectedIntegrations.some(
          (integration: any) => integration.provider === 'google'
        )
        // Check for both 'azure' and 'microsoft' provider names
        const microsoftConnected = response.data.connectedIntegrations.some(
          (integration: any) => integration.provider === 'azure' || integration.provider === 'microsoft'
        )
        
        setIsGoogleConnected(googleConnected)
        setIsMicrosoftConnected(microsoftConnected)
      } else {
        // Error loading integration status - will show manual option only
        setIsGoogleConnected(false)
        setIsMicrosoftConnected(false)
      }
    } catch (error) {
      // Error loading integration status - will show manual option only
      setIsGoogleConnected(false)
      setIsMicrosoftConnected(false)
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setOpen(false)
    setSelectedType(null)
  }
  const handleSuccess = () => {
    handleClose()
    onSuccessProp?.()
  }
  const handleBack = () => {
    setSelectedType(null)
  }

  const heading = useMemo(() => {
    switch (selectedType) {
      case "manual":
        return t('interview.schedule.headings.manual')
      case "google":
        return t('interview.schedule.headings.google')
      case "microsoft":
        return t('interview.schedule.headings.microsoft')
      default:
        return t('interview.schedule.headings.default')
    }
  }, [selectedType, t])

const headingIcon = useMemo(() => {
  switch (selectedType) {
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
    default:
      return (
        <CalendarIcon className="h-4 w-4" />
      )
  }
}, [selectedType])


  const renderTypeSelection = () => {
    // Show loading skeleton while checking integration status
    if (loading) {
      return (
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">{t('interview.schedule.choosePlatform.title')}</h3>
            <p className="text-xs text-muted-foreground">{t('interview.schedule.choosePlatform.loading')}</p>
          </div>
          <div className="flex flex-col divide-y rounded-md border">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3">
                <Skeleton className="h-5 w-5 shrink-0 rounded" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    // Check if any calendar service is connected
    const hasCalendarService = isGoogleConnected || isMicrosoftConnected

    // If no calendar service is connected, show connection prompt
    if (!hasCalendarService) {
      return (
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">{t('interview.schedule.choosePlatform.title')}</h3>
            <p className="text-xs text-muted-foreground">{t('interview.schedule.choosePlatform.connectPrompt')}</p>
          </div>

          {/* Manual option always available */}
          <div className="flex flex-col divide-y rounded-md border">
            <button
              type="button"
              onClick={() => setSelectedType("manual")}
              className="flex items-center gap-3 p-3 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="shrink-0">
                <LinkIcon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{t('interview.schedule.platforms.manual.label')}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
                </div>
                <p className="text-xs text-muted-foreground truncate">{t('interview.schedule.platforms.manual.description')}</p>
              </div>
            </button>
          </div>

          {/* Connect calendar services prompt */}
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="flex items-start gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 space-y-3">
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold">{t('interview.schedule.calendarPrompt.title')}</h4>
                  <p className="text-xs text-muted-foreground">
                    {t('interview.schedule.calendarPrompt.description')}
                  </p>
                </div>
                <LocaleLink href="/dashboard/integrations">
                  <Button size="sm" variant="outline" className="w-full sm:w-auto">
                    <ExternalLink className="mr-2 h-3 w-3" />
                    {t('interview.schedule.calendarPrompt.button')}
                  </Button>
                </LocaleLink>
              </div>
            </div>
          </div>
        </div>
      )
    }

    // Filter options to show only connected services + manual
    const availableOptions = interviewTypeOptions.filter(option => {
      if (option.value === "manual") return true
      if (option.value === "google") return isGoogleConnected
      if (option.value === "microsoft") return isMicrosoftConnected
      return false
    })

    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">{t('interview.schedule.choosePlatform.title')}</h3>
          <p className="text-xs text-muted-foreground">{t('interview.schedule.choosePlatform.description')}</p>
        </div>

        <div className="flex flex-col divide-y rounded-md border">
          {availableOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSelectedType(option.value)}
              className="flex items-center gap-3 p-3 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="shrink-0">{option.renderIcon()}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{option.label}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
                </div>
                <p className="text-xs text-muted-foreground truncate">{option.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  const renderSelectedComponent = () => {
    switch (selectedType) {
      case "manual":
        return <ManualInterview candidateId={candidateId} jobId={jobId} onBack={handleBack} onSuccess={handleSuccess} />
      case "google":
        return <GoogleInterview candidateId={candidateId} jobId={jobId} onBack={handleBack} onSuccess={handleSuccess} />
      case "microsoft":
        return (
          <MicrosoftInterview candidateId={candidateId} jobId={jobId} onBack={handleBack} onSuccess={handleSuccess} />
        )
      default:
        return renderTypeSelection()
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="flex h-[85vh] w-full max-w-xl flex-col overflow-y-auto">
        <DialogHeader className="space-y-1">
          <DialogTitle className="flex items-center gap-2 text-foreground text-base">
            {headingIcon}
            <span className="text-pretty">{heading}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t('interview.schedule.dialogDescription')}
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">{renderSelectedComponent()}</div>
      </DialogContent>
    </Dialog>
  )
}
