"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader, Plus, X } from "lucide-react"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { createQuestionnaire, updateQuestionnaire } from "@/lib/actions/questionare"
import { toast } from "sonner"
import { Questionnaire } from "@/types/questionnaire"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { useTranslation } from '@/components/providers/i18n-provider'

const QUESTION_CATEGORIES = [
  { value: "TECHNICAL_SKILLS", name: "Technical Skills" },
  { value: "EXPERIENCE", name: "Experience" },
  { value: "EDUCATION", name: "Education" },
  { value: "SOFT_SKILLS", name: "Soft Skills" },
  { value: "WORK_AUTHORIZATION", name: "Work Authorization" },
  { value: "AVAILABILITY", name: "Availability" },
  { value: "COMPENSATION", name: "Compensation" },
  { value: "CULTURAL_FIT", name: "Cultural Fit" },
  { value: "OTHER", name: "Other" }
] as const

const WEIGHTAGE_MIN = 1
const WEIGHTAGE_MAX = 100

const questionnaireSchema = z.object({
  question: z.string().min(5, "Question must be at least 5 characters"),
  questionType: z.enum(["TEXT", "NUMBER", "BOOLEAN", "DATE", "SINGLE_CHOICE", "MULTIPLE_CHOICE"]),
  options: z.array(z.string()).optional(),
  expectedAnswer: z.string().optional(),
  weightage: z.coerce
    .number()
    .int(`Importance must be a whole number between ${WEIGHTAGE_MIN} and ${WEIGHTAGE_MAX}`)
    .min(WEIGHTAGE_MIN, `Importance must be at least ${WEIGHTAGE_MIN}`)
    .max(WEIGHTAGE_MAX, `Importance must not exceed ${WEIGHTAGE_MAX}`)
    .default(1),
  category: z.string().optional(),
  isActive: z.boolean().default(true),
})

type QuestionnaireFormValues = z.infer<typeof questionnaireSchema>

interface CreateQuestionnaireDialogProps {
  questionnaire?: Questionnaire
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export function CreateQuestionnaireDialog({ questionnaire, trigger, onSuccess }: CreateQuestionnaireDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [options, setOptions] = useState<string[]>(questionnaire?.options || [])
  const [currentOption, setCurrentOption] = useState("")

  const isEditing = !!questionnaire

  const form = useForm<QuestionnaireFormValues>({
    resolver: zodResolver(questionnaireSchema),
    defaultValues: {
      question: questionnaire?.question || "",
      questionType: questionnaire?.questionType || "TEXT",
      expectedAnswer: questionnaire?.expectedAnswer || "",
      weightage: questionnaire?.weightage || 1,
      category: questionnaire?.category || "",
      isActive: questionnaire?.isActive ?? true,
    },
  })

  const questionType = form.watch("questionType")
  const requiresOptions = questionType === "SINGLE_CHOICE" || questionType === "MULTIPLE_CHOICE"

  const addOption = () => {
    if (currentOption.trim()) {
      setOptions([...options, currentOption.trim()])
      setCurrentOption("")
    }
  }

  const removeOption = (index: number) => {
    setOptions(options.filter((_, i) => i !== index))
  }

  const onSubmit = (values: QuestionnaireFormValues) => {
    startTransition(async () => {
      try {
        const payload = {
          ...values,
          options: requiresOptions ? options : undefined,
        }

        const result = isEditing
          ? await updateQuestionnaire(questionnaire.id, payload)
          : await createQuestionnaire(payload)

        if (result.success) {
          toast.success(t(isEditing ? 'questionnaire.createDialog.updateSuccess' : 'questionnaire.createDialog.createSuccess'))
          setOpen(false)
          form.reset()
          setOptions([])
          // Call the onSuccess callback to update the parent component
          onSuccess?.()
        } else {
          toast.error(result.error || t('questionnaire.createDialog.error'))
        }
      } catch (error) {
        toast.error(t('questionnaire.createDialog.genericError'))
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            {t('questionnaire.createQuestion')}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-2 pb-6">
          <DialogTitle className="text-xl font-semibold">
            {t(isEditing ? 'questionnaire.createDialog.editTitle' : 'questionnaire.createDialog.title')}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
            {t(isEditing ? 'questionnaire.createDialog.editDescription' : 'questionnaire.createDialog.description')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="question"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium text-foreground">
                    {t('questionnaire.createDialog.questionText')}
                  </FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder={t('questionnaire.createDialog.questionTextPlaceholder')}
                      className="resize-none min-h-[90px] text-sm leading-relaxed"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-muted-foreground">
                    {t('questionnaire.createDialog.questionTextDescription')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="questionType"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-sm font-medium text-foreground">
                      {t('questionnaire.createDialog.answerType')}
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="text-sm h-10">
                          <SelectValue placeholder="How should candidates answer?" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="TEXT">{t('questionnaire.questionTypes.TEXT')}</SelectItem>
                        <SelectItem value="NUMBER">{t('questionnaire.questionTypes.NUMBER')}</SelectItem>
                        <SelectItem value="BOOLEAN">{t('questionnaire.questionTypes.BOOLEAN')}</SelectItem>
                        <SelectItem value="DATE">{t('questionnaire.questionTypes.DATE')}</SelectItem>
                        <SelectItem value="SINGLE_CHOICE">{t('questionnaire.questionTypes.SINGLE_CHOICE')}</SelectItem>
                        <SelectItem value="MULTIPLE_CHOICE">{t('questionnaire.questionTypes.MULTIPLE_CHOICE')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-sm font-medium text-foreground">
                      {t('questionnaire.createDialog.category')}
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="text-sm h-10">
                          <SelectValue placeholder="Choose a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {QUESTION_CATEGORIES.map((category) => (
                          <SelectItem key={category.value} value={category.value}>
                            {t(`questionnaire.categories.${category.value}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {requiresOptions && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <FormLabel className="text-sm font-medium text-foreground">
                    {t('questionnaire.createDialog.answerOptions')}
                  </FormLabel>
                  <FormDescription className="text-xs text-muted-foreground">
                    {t('questionnaire.createDialog.answerOptionsDescription')}
                  </FormDescription>
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder={t('questionnaire.createDialog.optionPlaceholder')}
                    className="text-sm"
                    value={currentOption}
                    onChange={(e) => setCurrentOption(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addOption()
                      }
                    }}
                  />
                  <Button 
                    type="button" 
                    onClick={addOption} 
                    variant="secondary" 
                    size="icon"
                    className="shrink-0 h-10 w-10"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {options.length > 0 ? (
                  <div className="flex flex-wrap gap-2 p-3 rounded-lg border bg-muted/30">
                    {options.map((option, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary" 
                        className="gap-1.5 pl-3 pr-2 py-1.5 text-sm font-normal"
                      >
                        <span className="text-xs text-muted-foreground">#{index + 1}</span>
                        {option}
                        <button
                          type="button"
                          onClick={() => removeOption(index)}
                          className="ml-0.5 rounded-sm hover:bg-destructive/20 p-0.5 transition-colors"
                        >
                          <X className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 border-2 border-dashed rounded-lg bg-muted/20">
                    <p className="text-sm text-muted-foreground">{t('questionnaire.createDialog.noOptionsAdded')}</p>
                    <p className="text-xs text-muted-foreground/70 mt-1">{t('questionnaire.createDialog.noOptionsHelp')}</p>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-4 rounded-lg border p-4 bg-muted/20">
              <div className="space-y-1">
                <h4 className="text-sm font-medium text-foreground">{t('questionnaire.createDialog.scoringSettings')}</h4>
                <p className="text-xs text-muted-foreground">{t('questionnaire.createDialog.scoringDescription')}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="expectedAnswer"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="text-sm font-medium text-foreground">
                        {t('questionnaire.createDialog.expectedAnswer')}
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder={t('questionnaire.createDialog.expectedAnswerPlaceholder')}
                          className="text-sm h-10"
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-muted-foreground">
                        {t('questionnaire.createDialog.expectedAnswerDescription')}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="weightage"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="text-sm font-medium text-foreground">
                        {t('questionnaire.createDialog.importance')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={WEIGHTAGE_MIN}
                          max={WEIGHTAGE_MAX}
                          step={1}
                          className="text-sm h-10"
                          name={field.name}
                          ref={field.ref}
                          value={field.value ?? ""}
                          onChange={(e) => {
                            const raw = e.target.value
                            if (raw === "") {
                              field.onChange("")
                              return
                            }
                            const parsed = Number(raw)
                            if (Number.isNaN(parsed)) return
                            // Keep typed values inside 1-100
                            field.onChange(Math.min(WEIGHTAGE_MAX, Math.trunc(parsed)))
                          }}
                          onBlur={() => {
                            const value = Number(field.value)
                            if (!Number.isFinite(value) || value < WEIGHTAGE_MIN) {
                              field.onChange(WEIGHTAGE_MIN)
                            }
                            field.onBlur()
                          }}
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-muted-foreground">
                        {t('questionnaire.createDialog.importanceDescription')}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {isEditing && (
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-muted/20">
                    <div className="space-y-0.5 flex-1">
                      <FormLabel className="text-sm font-medium text-foreground">
                        {t('questionnaire.createDialog.questionStatus')}
                      </FormLabel>
                      <FormDescription className="text-xs text-muted-foreground pr-4">
                        {t('questionnaire.createDialog.questionStatusDescription')}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            )}

            <DialogFooter className="gap-2 pt-6 border-t">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setOpen(false)}
                className="text-sm"
              >
                {t('questionnaire.createDialog.cancel')}
              </Button>
              <Button 
                type="submit" 
                disabled={isPending || (requiresOptions && options.length === 0)}
                className="text-sm min-w-[100px]"
              >
                {isPending ? (
                  <>
                    <span className="inline-block animate-spin mr-2"><Loader /></span>
                    {t('questionnaire.createDialog.saving')}
                  </>
                ) : (
                  <>
                    {t(isEditing ? 'questionnaire.createDialog.update' : 'questionnaire.createDialog.save')}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
