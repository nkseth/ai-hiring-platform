"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Questionnaire } from "@/types/questionnaire"
import { Calendar, Hash, Tag, CheckCircle, XCircle, Users, Briefcase } from 'lucide-react'
import { Separator } from "@/components/ui/separator"
import { useTranslation } from '@/components/providers/i18n-provider'

interface ViewQuestionnaireDialogProps {
  questionnaire: Questionnaire | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const getQuestionTypeBadgeVariant = (type: string) => {
  switch (type) {
    case "TEXT":
      return "default" as const
    case "NUMBER":
      return "secondary" as const
    case "BOOLEAN":
      return "outline" as const
    case "DATE":
      return "outline" as const
    case "SINGLE_CHOICE":
      return "default" as const
    case "MULTIPLE_CHOICE":
      return "secondary" as const
    default:
      return "outline" as const
  }
}

const formatDate = (dateString: string | Date) => {
  return new Date(dateString).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function ViewQuestionnaireDialog({
  questionnaire,
  open,
  onOpenChange,
}: ViewQuestionnaireDialogProps) {
  const { t } = useTranslation()
  
  if (!questionnaire) return null

  const typeName = t(`questionnaire.questionTypes.${questionnaire.questionType}`)
  const variant = getQuestionTypeBadgeVariant(questionnaire.questionType)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{t('questionnaire.viewDialog.title')}</DialogTitle>
          <DialogDescription>
            {t('questionnaire.viewDialog.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Status Badge */}
          <div className="flex items-center justify-between">
            <Badge variant={questionnaire.isActive ? "default" : "destructive"} className="text-sm">
              {questionnaire.isActive ? (
                <>
                  <CheckCircle className="mr-1 h-3 w-3" />
                  {t('questionnaire.viewDialog.active')}
                </>
              ) : (
                <>
                  <XCircle className="mr-1 h-3 w-3" />
                  {t('questionnaire.viewDialog.inactive')}
                </>
              )}
            </Badge>
            <Badge variant={variant}>{typeName}</Badge>
          </div>

          {/* Question */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {t('questionnaire.viewDialog.question')}
            </h3>
            <p className="text-lg font-medium leading-relaxed">{questionnaire.question}</p>
          </div>

          <Separator />

          {/* Category */}
          {questionnaire.category && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <Tag className="h-4 w-4" />
                {t('questionnaire.viewDialog.category')}
              </h3>
              <Badge variant="outline" className="text-sm">
                {t(`questionnaire.categories.${questionnaire.category}`)}
              </Badge>
            </div>
          )}

          {/* Expected Answer */}
          {questionnaire.expectedAnswer && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {t('questionnaire.viewDialog.expectedAnswer')}
              </h3>
              <p className="text-sm bg-muted p-3 rounded-md">{questionnaire.expectedAnswer}</p>
            </div>
          )}

          {/* Options (for choice-based questions) */}
          {questionnaire.options && questionnaire.options.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {t('questionnaire.viewDialog.options')}
              </h3>
              <ul className="space-y-2">
                {questionnaire.options.map((option, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-medium shrink-0">
                      {index + 1}
                    </span>
                    <span className="pt-0.5">{option}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Separator />

          {/* Weightage */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <Hash className="h-4 w-4" />
                {t('questionnaire.viewDialog.weightage')}
              </h3>
              <p className="text-2xl font-bold">{questionnaire.weightage ?? 1}</p>
            </div>

            {/* Usage Stats */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                {t('questionnaire.viewDialog.jobsUsing')}
              </h3>
              <p className="text-2xl font-bold">{questionnaire._count?.jobLinks || 0}</p>
            </div>
          </div>

          {/* Response Stats */}
          {questionnaire._count && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <Users className="h-4 w-4" />
                {t('questionnaire.viewDialog.totalResponses')}
              </h3>
              <p className="text-2xl font-bold">{questionnaire._count.responses || 0}</p>
            </div>
          )}

          <Separator />

          {/* Timestamps */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {t('questionnaire.viewDialog.created')}
              </h3>
              <p className="text-muted-foreground">{formatDate(questionnaire.createdAt)}</p>
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {t('questionnaire.viewDialog.updated')}
              </h3>
              <p className="text-muted-foreground">{formatDate(questionnaire.updatedAt)}</p>
            </div>
          </div>

          {/* IDs for reference */}
          <div className="pt-4 border-t">
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>{t('questionnaire.viewDialog.questionId')}: <span className="font-mono font-semibold">{questionnaire.id}</span></span>
              {questionnaire.organizationId && (
                <span>{t('questionnaire.viewDialog.organizationId')}: <span className="font-mono font-semibold">{questionnaire.organizationId}</span></span>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('questionnaire.viewDialog.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
