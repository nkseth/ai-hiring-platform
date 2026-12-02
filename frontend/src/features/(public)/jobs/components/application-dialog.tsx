"use client"

import type React from "react"
import { useState, useCallback } from "react"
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
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Upload, X, CheckCircle, ChevronRight, ChevronLeft, Loader2, AlertCircle, RefreshCcw } from "lucide-react"
import { useDropzone } from "react-dropzone"
import { toast } from "sonner"
import { applyToJobWithResume } from "@/lib/actions/public/public-job"
import type { ResumeUploadLifecycleStatus } from "@/lib/resume-upload"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MultiSelect } from "@/components/ui/multi-select"

interface Questionnaire {
  id: number
  question: string
  questionType: "TEXT" | "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "BOOLEAN" | "NUMBER" | "DATE"
  options: string[] | null
  category: string
  isRequired: boolean
  order: number
  weightage: number
}

interface ApplicationDialogProps {
  jobId: number
  jobTitle: string
  organizationId?: number
  questionnaires?: Questionnaire[]
  questionnaireEnabled?: boolean
  translations: any
  children: React.ReactNode
}

type UploadUiState = {
  status: "idle" | ResumeUploadLifecycleStatus
  progress: number
  error?: string
}

export function ApplicationDialog({ 
  jobId, 
  jobTitle, 
  organizationId, 
  questionnaires = [],
  questionnaireEnabled = false,
  translations,
  children 
}: ApplicationDialogProps) {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [consentAccepted, setConsentAccepted] = useState(false)
  const [uploadState, setUploadState] = useState<UploadUiState>({ status: "idle", progress: 0 })
  const [currentStep, setCurrentStep] = useState<"questionnaire" | "resume">(
    questionnaireEnabled && questionnaires.length > 0 ? "questionnaire" : "resume"
  )
  
  // Store questionnaire responses
  const [responses, setResponses] = useState<Record<number, any>>({})

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0]
    if (selectedFile) {
      // Validate file type
      const allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ]

      if (!allowedTypes.includes(selectedFile.type)) {
        toast.error(translations.errors.invalidFileType)
        return
      }

      // Validate file size (5MB limit)
      if (selectedFile.size > 5 * 1024 * 1024) {
        toast.error(translations.errors.fileTooLarge)
        return
      }

      setFile(selectedFile)
      setUploadState({ status: "idle", progress: 0 })
    }
  }, [translations])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    multiple: false,
  })

  const handleResponseChange = (questionnaireId: number, value: any) => {
    setResponses(prev => ({
      ...prev,
      [questionnaireId]: value
    }))
  }

  const validateQuestionnaires = () => {
    const requiredQuestions = questionnaires.filter(q => q.isRequired)
    for (const question of requiredQuestions) {
      const response = responses[question.id]
      
      // Check if response is missing or empty
      if (response === undefined || response === null || response === "") {
        toast.error(translations.errors.pleaseAnswer.replace('{question}', question.question))
        return false
      }
      
      // For multiple choice, check if array is empty
      if (question.questionType === "MULTIPLE_CHOICE" && Array.isArray(response) && response.length === 0) {
        toast.error(translations.errors.selectAtLeastOne.replace('{question}', question.question))
        return false
      }
    }
    return true
  }

  const handleNext = () => {
    if (currentStep === "questionnaire") {
      if (!validateQuestionnaires()) {
        return
      }
      setCurrentStep("resume")
    }
  }

  const handleBack = () => {
    if (currentStep === "resume") {
      setCurrentStep("questionnaire")
    }
  }

  const handleUploadStatusChange = (status: ResumeUploadLifecycleStatus) => {
    setUploadState((prev) => ({
      ...prev,
      status,
      error: status === "error" ? prev.error : undefined,
    }))
  }

  const handleUploadProgress = (percent: number) => {
    setUploadState((prev) => ({
      ...prev,
      progress: percent,
    }))
  }

  const submitApplication = async () => {
    if (!file) {
      toast.error(translations.errors.pleaseUploadResume)
      return
    }

    if (!consentAccepted) {
      toast.error(translations.errors.pleaseAcceptConsent)
      return
    }

    setIsSubmitting(true)
    setUploadState({ status: "preparing", progress: 0 })

    try {
      const questionnaireResponses = questionnaireEnabled && questionnaires.length > 0
        ? Object.entries(responses).map(([questionnaireId, answer]) => ({
            questionnaireId: parseInt(questionnaireId),
            answer: typeof answer === "object" ? JSON.stringify(answer) : String(answer)
          }))
        : undefined

      const response = await applyToJobWithResume(
        jobId,
        file,
        organizationId,
        questionnaireResponses,
        {
          onStatusChange: handleUploadStatusChange,
          onUploadProgress: ({ percent }) => handleUploadProgress(percent),
        }
      )

      if (response.success) {
        setUploadState({ status: "completed", progress: 100 })
        setIsSubmitted(true)
        toast.success(translations.success.submitted)
        setTimeout(() => {
          setOpen(false)
          resetDialog()
        }, 3000)
      } else {
        setUploadState({
          status: "error",
          progress: 100,
          error: response.error || translations.errors.failedToSubmit,
        })
        toast.error(response.error || translations.errors.failedToSubmit)
      }
    } catch (error) {
      setUploadState({
        status: "error",
        progress: 100,
        error: translations.errors.unexpectedError,
      })
      toast.error(translations.errors.unexpectedError)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await submitApplication()
  }

  const removeFile = () => {
    if (isSubmitting) return
    setFile(null)
    setUploadState({ status: "idle", progress: 0 })
  }

  const resetDialog = () => {
    setFile(null)
    setIsSubmitted(false)
    setConsentAccepted(false)
    setUploadState({ status: "idle", progress: 0 })
    setResponses({})
    setCurrentStep(questionnaireEnabled && questionnaires.length > 0 ? "questionnaire" : "resume")
  }

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen)
    if (!newOpen) {
      resetDialog()
    }
  }

  const uploadStatusLabel =
    uploadState.status === "preparing"
      ? translations.uploadPreparing
      : uploadState.status === "uploading"
        ? translations.uploadingResume
        : uploadState.status === "retrying"
          ? translations.uploadRetrying
          : uploadState.status === "confirming"
            ? translations.finalizingApplication
            : uploadState.status === "error"
              ? translations.uploadFailed
              : translations.readyToSubmit

  const renderQuestionField = (question: Questionnaire) => {
    const value = responses[question.id] || ""

    switch (question.questionType) {
      case "TEXT":
        return (
          <Input
            id={`question-${question.id}`}
            value={value}
            onChange={(e) => handleResponseChange(question.id, e.target.value)}
            placeholder={translations.questionTypes.text}
            className="h-9 text-sm"
            required={question.isRequired}
          />
        )

      case "SINGLE_CHOICE":
        if (!question.options || question.options.length === 0) return null
        return (
          <Select
            value={value}
            onValueChange={(val) => handleResponseChange(question.id, val)}
            required={question.isRequired}
          >
            <SelectTrigger className="h-9 text-sm w-full">
              <SelectValue placeholder={translations.questionTypes.singleChoice} />
            </SelectTrigger>
            <SelectContent>
              {question.options.map((option, idx) => (
                <SelectItem key={idx} value={option} className="text-sm">
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )

      case "MULTIPLE_CHOICE":
        if (!question.options || question.options.length === 0) return null
        const multiValue = Array.isArray(value) ? value : []
        return (
          <MultiSelect
            options={question.options.map(opt => ({ label: opt, value: opt }))}
            selected={multiValue}
            onSelectionChange={(selected) => handleResponseChange(question.id, selected)}
            placeholder={translations.questionTypes.multipleChoice}
            className="text-sm h-9 w-full"
          />
        )

      case "BOOLEAN":
        return (
          <Select
            value={value}
            onValueChange={(val) => handleResponseChange(question.id, val)}
            required={question.isRequired}
          >
            <SelectTrigger className="h-9 text-sm w-full">
              <SelectValue placeholder={translations.questionTypes.boolean} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true" className="text-sm">{translations.questionTypes.yes}</SelectItem>
              <SelectItem value="false" className="text-sm">{translations.questionTypes.no}</SelectItem>
            </SelectContent>
          </Select>
        )

      case "NUMBER":
        return (
          <Input
            id={`question-${question.id}`}
            type="number"
            value={value}
            onChange={(e) => handleResponseChange(question.id, e.target.value)}
            placeholder={translations.questionTypes.number}
            className="h-9 text-sm"
            required={question.isRequired}
          />
        )

      case "DATE":
        return (
          <Input
            id={`question-${question.id}`}
            type="date"
            value={value}
            onChange={(e) => handleResponseChange(question.id, e.target.value)}
            className="h-9 text-sm"
            required={question.isRequired}
          />
        )

      default:
        return null
    }
  }

  const renderQuestionnaireStep = () => {
    if (!questionnaires || questionnaires.length === 0) return null

    // Sort questions by order
    const sortedQuestions = [...questionnaires].sort((a, b) => a.order - b.order)

    const totalQuestions = questionnaires.length
    const answeredQuestions = Object.keys(responses).filter(key => {
      const response = responses[parseInt(key)]
      if (Array.isArray(response)) return response.length > 0
      return response !== undefined && response !== null && response !== ""
    }).length

    const requiredQuestions = questionnaires.filter(q => q.isRequired)
    const allRequiredAnswered = requiredQuestions.every(q => {
      const response = responses[q.id]
      if (Array.isArray(response)) return response.length > 0
      return response !== undefined && response !== null && response !== ""
    })

    return (
      <div className="space-y-4">
        {/* Header Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">{translations.additionalQuestions}</h3>
            <Badge variant="secondary" className="text-xs px-2 py-0.5">
              {translations.answered.replace('{answered}', answeredQuestions.toString()).replace('{total}', totalQuestions.toString())}
            </Badge>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-muted rounded-full h-1">
            <div 
              className="bg-primary h-1 rounded-full transition-all duration-300"
              style={{ width: `${(answeredQuestions / totalQuestions) * 100}%` }}
            />
          </div>
        </div>

        {/* Questions List */}
        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
          {sortedQuestions.map((question) => (
            <div key={question.id} className="space-y-1.5">
              <Label 
                htmlFor={`question-${question.id}`} 
                className="text-sm font-medium text-foreground"
              >
                {question.question}
                {question.isRequired && (
                  <span className="text-destructive ml-1" title="Required">*</span>
                )}
              </Label>
              {renderQuestionField(question)}
            </div>
          ))}
        </div>

        {/* Footer with Actions */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t">
          {!allRequiredAnswered && (
            <p className="text-xs text-destructive">
              {translations.pleaseAnswerRequired}
            </p>
          )}
          <div className="flex items-center gap-2 ml-auto">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
              {translations.cancel}
            </Button>
            <Button 
              type="button" 
              size="sm"
              onClick={handleNext}
              disabled={!allRequiredAnswered}
              className="gap-1.5"
            >
              {translations.continue}
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const renderResumeStep = () => {
    return (
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        {/* Resume Upload */}
        <div className="space-y-2 sm:space-y-3">
          <h4 className="text-sm font-medium text-foreground">{translations.resumeRequired}</h4>
          {!file ? (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-6 sm:p-8 text-center cursor-pointer transition-all duration-200 ${
                isDragActive 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-primary/50 hover:bg-muted/50"
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="mx-auto h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground mb-2 sm:mb-3" />
              <p className="text-sm sm:text-base font-medium text-foreground mb-1 sm:mb-2">
                {isDragActive ? translations.dropResumeHere : translations.uploadResume}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3 px-2">
                {translations.dragAndDrop}
              </p>
              <p className="text-xs text-muted-foreground">
                {translations.supportedFormats}
              </p>
            </div>
          ) : (
            <div className="border rounded-lg p-3 sm:p-4 bg-muted/50 border-border">
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <div className="flex items-start space-x-2 sm:space-x-3 flex-1 min-w-0">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                    <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground text-sm truncate" title={file.name}>
                      {file.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-1 sm:gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                      <span className="text-xs text-muted-foreground hidden sm:inline">•</span>
                      <span className={`text-xs font-medium ${uploadState.status === "error" ? "text-destructive" : isSubmitting ? "text-primary" : "text-green-600 dark:text-green-400"}`}>
                        {uploadStatusLabel}
                      </span>
                    </div>
                    {uploadState.status !== "idle" && uploadState.status !== "completed" && (
                      <div className="mt-3 space-y-2">
                        <Progress value={uploadState.progress} className="h-1.5" />
                        <div className="flex items-start gap-2 text-xs">
                          {uploadState.status === "error" ? (
                            <AlertCircle className="h-3.5 w-3.5 text-destructive mt-0.5 shrink-0" />
                          ) : (
                            <Loader2 className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0 animate-spin" />
                          )}
                          <span className={uploadState.status === "error" ? "text-destructive" : "text-muted-foreground"}>
                            {uploadState.status === "error"
                              ? uploadState.error || translations.errors.failedToSubmit
                              : uploadStatusLabel}
                          </span>
                        </div>
                        {uploadState.status === "error" && (
                          <Button type="button" variant="outline" size="sm" onClick={submitApplication} className="h-8 gap-1.5">
                            <RefreshCcw className="h-3.5 w-3.5" />
                            {translations.retrySubmission}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={removeFile}
                  disabled={isSubmitting}
                  className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 sm:mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-xs sm:text-sm text-blue-800 dark:text-blue-200 font-medium mb-1.5 sm:mb-2">{translations.resumeRequirements}</p>
          <ul className="list-disc list-inside text-xs text-blue-700 dark:text-blue-300 space-y-1">
            <li className="leading-relaxed">{translations.requirementEmail}</li>
            <li className="leading-relaxed">{translations.requirementPhone}</li>
            <li className="leading-relaxed">{translations.requirementPhoneFormat}</li>
          </ul>
        </div>

        {/* Consent Checkbox */}
        <div className="flex items-start space-x-2 sm:space-x-3 p-3 sm:p-4 bg-muted/30 rounded-lg border">
          <Checkbox
            id="consent"
            checked={consentAccepted}
            onCheckedChange={(checked) => setConsentAccepted(checked === true)}
            className="mt-0.5 shrink-0"
          />
          <label
            htmlFor="consent"
            className="text-xs sm:text-sm text-muted-foreground leading-relaxed cursor-pointer"
          >
            {translations.consent}
          </label>
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-2 pt-4 sm:pt-0">
          {questionnaireEnabled && questionnaires.length > 0 && (
            <Button type="button" variant="outline" onClick={handleBack} className="w-full sm:w-auto order-last sm:order-first">
              <ChevronLeft className=" h-4 w-4" />
              {translations.back}
            </Button>
          )}
          <div className="flex flex-col-reverse sm:flex-row gap-2 w-full sm:w-auto sm:ml-auto">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="w-full sm:w-auto">
              {translations.cancel}
            </Button>
            <Button type="submit" disabled={isSubmitting || !file || !consentAccepted} className="w-full sm:w-auto">
              {isSubmitting ? uploadStatusLabel : uploadState.status === "error" ? translations.retrySubmission : translations.submitApplication}
            </Button>
          </div>
        </DialogFooter>
      </form>
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-hidden flex flex-col w-[95vw] max-w-[95vw] sm:w-full sm:max-w-[650px]">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl pr-6">{translations.title.replace('{jobTitle}', jobTitle)}</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {currentStep === "questionnaire" 
              ? translations.questionnaireDescription
              : translations.resumeDescription
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto -mx-4 px-4 sm:-mx-6 sm:px-6">
          {isSubmitted ? (
            <div className="flex flex-col items-center justify-center py-6 sm:py-8 space-y-3">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 sm:w-7 sm:h-7 text-green-600 dark:text-green-400" />
              </div>
              <div className="text-center space-y-1 px-4">
                <h3 className="text-base sm:text-lg font-semibold text-foreground">{translations.applicationSubmitted}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-sm">
                  {translations.thankYou}
                </p>
              </div>
            </div>
          ) : (
            <>
              {currentStep === "questionnaire" && renderQuestionnaireStep()}
              {currentStep === "resume" && renderResumeStep()}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
