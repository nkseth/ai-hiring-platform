"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Badge } from "@/components/ui/badge"
import { useTranslation } from "@/components/providers/i18n-provider"
import {
  type HiringFlowStage,
  HiringStageType,
  getStageDisplayName,
  ScreeningStageOption,
  InterviewStageOption,
  AssessmentStageOption,
  getScreeningDescription,
  getInterviewDescription,
  getAssessmentDescription,
} from "@/types/hiring-flow"

interface EditLevelDialogProps {
  stage: HiringFlowStage
  stageType: HiringStageType
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (stage: HiringFlowStage) => void
}

const stageColors = {
  [HiringStageType.SOURCING]: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    accent: "bg-blue-500",
  },
  [HiringStageType.SCREENING]: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    accent: "bg-amber-500",
  },
  [HiringStageType.ASSESSMENT]: {
    bg: "bg-violet-50",
    border: "border-violet-200",
    accent: "bg-violet-500",
  },
  [HiringStageType.INTERVIEW]: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    accent: "bg-emerald-500",
  },
  [HiringStageType.OFFER]: {
    bg: "bg-orange-50",
    border: "border-orange-200",
    accent: "bg-orange-500",
  },
  [HiringStageType.HIRING]: {
    bg: "bg-rose-50",
    border: "border-rose-200",
    accent: "bg-rose-500",
  },
}

export function EditLevelDialog({ stage, stageType, open, onOpenChange, onSave }: EditLevelDialogProps) {
  const { t } = useTranslation()
  const colors = stageColors[stageType] || stageColors[HiringStageType.SCREENING]
  const [selectedScreeningOption, setSelectedScreeningOption] = useState<ScreeningStageOption | undefined>(
    stage.screeningStageOption,
  )
  const [selectedInterviewOption, setSelectedInterviewOption] = useState<InterviewStageOption | undefined>(
    stage.interviewStageOption,
  )
  const [selectedAssessmentOption, setSelectedAssessmentOption] = useState<AssessmentStageOption | undefined>(
    stage.assessmentStageOption,
  )

  const formSchema = z.object({
    screeningStageOption: z
      .enum([
        ScreeningStageOption.MANUAL,
        ScreeningStageOption.AI_VERIFICATION,
        ScreeningStageOption.AI_SCREENING,
        ScreeningStageOption.AI_INTERVIEW,
      ])
      .optional(),
    interviewStageOption: z.enum([InterviewStageOption.TECHNICAL, InterviewStageOption.NONTECHNICAL]).optional(),
    assessmentStageOption: z.enum([AssessmentStageOption.TECHNICAL, AssessmentStageOption.NONTECHNICAL]).optional(),
  })

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      screeningStageOption: stage.screeningStageOption,
      interviewStageOption: stage.interviewStageOption,
      assessmentStageOption: stage.assessmentStageOption,
    },
  })

  useEffect(() => {
    form.reset({
      screeningStageOption: stage.screeningStageOption,
      interviewStageOption: stage.interviewStageOption,
      assessmentStageOption: stage.assessmentStageOption,
    })
    setSelectedScreeningOption(stage.screeningStageOption)
    setSelectedInterviewOption(stage.interviewStageOption)
    setSelectedAssessmentOption(stage.assessmentStageOption)
  }, [stage, form])

  const handleSaveChanges = () => {
    const values = form.getValues()
    onSave({
      ...stage,
      screeningStageOption: values.screeningStageOption,
      interviewStageOption: values.interviewStageOption,
      assessmentStageOption: values.assessmentStageOption,
    })
    onOpenChange(false)
  }

  const renderStageSpecificFields = () => {
    switch (stageType) {
      case HiringStageType.SCREENING:
        return (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="screeningStageOption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('hiringFlow.screeningOptions')}</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value as ScreeningStageOption)
                      setSelectedScreeningOption(value as ScreeningStageOption)
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t('hiringFlow.screeningOptions')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={ScreeningStageOption.MANUAL}>{t('hiringFlow.manual')}</SelectItem>
                      <SelectItem value={ScreeningStageOption.AI_VERIFICATION}>{t('hiringFlow.aiVerification')}</SelectItem>
                      <SelectItem value={ScreeningStageOption.AI_SCREENING}>{t('hiringFlow.aiScreening')}</SelectItem>
                      <SelectItem value={ScreeningStageOption.AI_INTERVIEW}>{t('hiringFlow.aiInterview')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {selectedScreeningOption && (
              <p className="text-muted-foreground text-sm">{getScreeningDescription(selectedScreeningOption)}</p>
            )}
          </div>
        )

      case HiringStageType.INTERVIEW:
        return (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="interviewStageOption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('hiringFlow.interviewOptions')}</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value as InterviewStageOption)
                      setSelectedInterviewOption(value as InterviewStageOption)
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t('hiringFlow.interviewOptions')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={InterviewStageOption.TECHNICAL}>{t('hiringFlow.technical')}</SelectItem>
                      <SelectItem value={InterviewStageOption.NONTECHNICAL}>{t('hiringFlow.nonTechnical')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {selectedInterviewOption && (
              <p className="text-muted-foreground text-sm">{getInterviewDescription(selectedInterviewOption)}</p>
            )}
          </div>
        )

      case HiringStageType.ASSESSMENT:
        return (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="assessmentStageOption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('hiringFlow.assessmentOptions')}</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value as AssessmentStageOption)
                      setSelectedAssessmentOption(value as AssessmentStageOption)
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t('hiringFlow.assessmentOptions')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={AssessmentStageOption.TECHNICAL}>{t('hiringFlow.technical')}</SelectItem>
                      <SelectItem value={AssessmentStageOption.NONTECHNICAL}>{t('hiringFlow.nonTechnical')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {selectedAssessmentOption && (
              <p className="text-muted-foreground text-sm">{getAssessmentDescription(selectedAssessmentOption)}</p>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="-m-6 mb-6 rounded-t-lg p-6">
          <div className="flex items-center gap-3">
            <div className={`${colors.accent} flex h-10 w-10 items-center justify-center rounded-full text-white`}>
              <span className="text-sm font-semibold">{getStageDisplayName(stageType)[0]}</span>
            </div>
            <div>
              <DialogTitle className="text-lg">{t('hiringFlow.stageOptions')}</DialogTitle>
              <Badge variant="secondary" className="mt-1">
                {stage.stageName}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto">
          <Form {...form}>
            <div className="space-y-6">
              {renderStageSpecificFields()}

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  {t('hiringFlow.cancel')}
                </Button>
                <Button type="button" onClick={handleSaveChanges}>
                  {t('hiringFlow.save')}
                </Button>
              </div>
            </div>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
