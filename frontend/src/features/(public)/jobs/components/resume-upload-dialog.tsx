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
import { Upload, X, CheckCircle, Loader2, AlertCircle, RefreshCcw } from "lucide-react"
import { useDropzone } from "react-dropzone"
import { toast } from "sonner"
import { applyToJobWithResume } from "@/lib/actions/public/public-job"
import type { ResumeUploadLifecycleStatus } from "@/lib/resume-upload"


interface ResumeUploadDialogProps {
  jobId: number
  jobTitle: string
  organizationId?: number
  children: React.ReactNode
  questionnaireResponses?: Array<{ questionnaireId: number; answer: any }>
}

type UploadUiState = {
  status: "idle" | ResumeUploadLifecycleStatus
  progress: number
  error?: string
}

export function ResumeUploadDialog({ jobId, jobTitle, organizationId, questionnaireResponses, children }: ResumeUploadDialogProps) {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [consentAccepted, setConsentAccepted] = useState(false)
  const [uploadState, setUploadState] = useState<UploadUiState>({ status: "idle", progress: 0 })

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
        toast.error("Invalid file type. Please upload a PDF or Word document.")
        return
      }

      // Validate file size (5MB limit)
      if (selectedFile.size > 5 * 1024 * 1024) {
        toast.error("File too large. Please upload a file smaller than 5MB.")
        return
      }

      setFile(selectedFile)
      setUploadState({ status: "idle", progress: 0 })
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    multiple: false,
  })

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
      toast.error("Please upload your resume to apply.")
      return
    }

    if (!consentAccepted) {
      toast.error("Please accept the consent terms to submit your application.")
      return
    }

    setIsSubmitting(true)
    setUploadState({ status: "preparing", progress: 0 })

    try {
      const response = await applyToJobWithResume(jobId, file, organizationId, questionnaireResponses, {
        onStatusChange: handleUploadStatusChange,
        onUploadProgress: ({ percent }) => handleUploadProgress(percent),
      })

      if (response.success) {
        setUploadState({ status: "completed", progress: 100 })
        setIsSubmitted(true)
        toast.success("Application submitted successfully! We'll review your application and get back to you soon.")
        // Reset after showing success
        setTimeout(() => {
          setOpen(false)
          setFile(null)
          setIsSubmitted(false)
          setUploadState({ status: "idle", progress: 0 })
        }, 3000)
      } else {
        setUploadState({ status: "error", progress: 100, error: response.error || "Failed to submit your application. Please try again." })
        toast.error(response.error || "Failed to submit your application. Please try again.")
      }
    } catch (error) {
      setUploadState({ status: "error", progress: 100, error: "An unexpected error occurred. Please try again." })
      toast.error("An unexpected error occurred. Please try again.")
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
  }

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen)
    if (!newOpen) {
      resetDialog()
    }
  }

  const uploadStatusLabel =
    uploadState.status === "preparing"
      ? "Preparing secure upload..."
      : uploadState.status === "uploading"
        ? "Uploading resume securely..."
        : uploadState.status === "retrying"
          ? "Refreshing upload link and retrying..."
          : uploadState.status === "confirming"
            ? "Finalizing application..."
            : uploadState.status === "error"
              ? "Upload failed"
              : "Ready to submit"

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Apply for {jobTitle}</DialogTitle>
          <DialogDescription>
            Upload your resume to apply for this position. We&apos;ll review your application and get back to you soon.
          </DialogDescription>
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <p className="text-sm text-blue-800 dark:text-blue-200 font-medium mb-2">Resume Requirements</p>
            <ul className="list-disc list-inside text-xs text-blue-700 dark:text-blue-300 space-y-1">
              <li>Include a valid email address on your resume.</li>
              <li>Include a phone number with the country code (e.g., <span className="font-mono">+15551234567</span>).</li>
              <li>Ensure phone numbers are properly formatted and reachable.</li>
            </ul>
          </div>
        </DialogHeader>

        {isSubmitted ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-lg font-semibold text-foreground">Application Submitted!</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Thank you for applying. We&apos;ll review your application and contact you if there&apos;s a match.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Resume Upload */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-foreground">Resume *</h4>
              {!file ? (
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200 ${
                    isDragActive 
                      ? "border-primary bg-primary/5" 
                      : "border-border hover:border-primary/50 hover:bg-muted/50"
                  }`}
                >
                  <input {...getInputProps()} />
                  <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                  <p className="text-base font-medium text-foreground mb-2">
                    {isDragActive ? "Drop your resume here" : "Upload your resume"}
                  </p>
                  <p className="text-sm text-muted-foreground mb-3">
                    Drag and drop your file here, or click to browse
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Supports PDF, DOC, DOCX (max 5MB)
                  </p>
                </div>
              ) : (
                <div className="border rounded-lg p-4 bg-muted/50 border-border">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                        <CheckCircle className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground text-sm truncate max-w-[280px]" title={file.name}>
                          {file.name}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </span>
                          <span className="text-xs text-muted-foreground">•</span>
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
                                  ? uploadState.error || "Failed to submit your application. Please try again."
                                  : uploadStatusLabel}
                              </span>
                            </div>
                            {uploadState.status === "error" && (
                              <Button type="button" variant="outline" size="sm" onClick={submitApplication} className="h-8 gap-1.5">
                                <RefreshCcw className="h-3.5 w-3.5" />
                                Retry submission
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

            {/* Consent Checkbox */}
            <div className="flex items-start space-x-3 p-4 bg-muted/30 rounded-lg border">
              <Checkbox
                id="consent"
                checked={consentAccepted}
                onCheckedChange={(checked) => setConsentAccepted(checked === true)}
                className="mt-0.5"
              />
              <label
                htmlFor="consent"
                className="text-sm text-muted-foreground leading-relaxed cursor-pointer"
              >
                By uploading a resume, you consent to the secure collection and processing of your resume, employment, and voice data for job evaluation, with recruiters accessing only relevant insights for fair assessment.
              </label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !file || !consentAccepted}>
                {isSubmitting ? uploadStatusLabel : uploadState.status === "error" ? "Retry submission" : "Submit Application"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
