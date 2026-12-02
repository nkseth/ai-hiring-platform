import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { OrganizationHeader } from "@/components/layout/organization-header"

import type { PublicJobs } from "@/types/public-job"
import { MapPin, Calendar, Building2, Clock, Briefcase, Tag, FileText, Send } from "lucide-react"
import { formatDistanceToNow, format } from "date-fns"
import { ApplicationDialog } from "@/features/(public)/jobs/components/application-dialog"
import { getJobQuestionnaires, getPublicJob } from "@/lib/actions/public/public-job"
import { decryptJobId } from "@/lib/id-encoder"
import { getDictionary } from "@/i18n/get-dictionary"
import { type Locale } from "@/i18n/config"

interface ApplyPageProps {
  params: Promise<{
    locale: Locale
    jobId: string
  }>
}

export default async function ApplyPage({ params }: ApplyPageProps) {
  const resolvedParams = await params;
  const dictionary = await getDictionary(resolvedParams.locale);
  
  // Decrypt the job ID from the URL parameter
  const jobId = decryptJobId(resolvedParams.jobId)
  
  if (!jobId) {
    notFound()
  }

  // Fetch job details using the decrypted job ID
  const response = await getPublicJob(jobId)
  
  if (!response.success || !response.data) {
    notFound()
  }

  // API may return shape { job: {...} } or the job object directly
  const raw = (response.data as any)
  const job: PublicJobs = raw.job ? raw.job : raw
  
  // Fetch questionnaires - use organizationId directly
  const jobQuestions = job.organizationId 
    ? await getJobQuestionnaires(jobId, job.organizationId)
    : { success: false, data: { questionnaires: [], questionnaireEnabled: false } }

  const isExpired = job.expiryDate ? new Date(job.expiryDate) < new Date() : false
  const skills: string[] = Array.isArray(job?.skills) ? job.skills : Array.isArray((job?.skills as any)?.skills) ? (job.skills as any).skills : []

  return (
    <>
      {/* Organization Header */}
      <OrganizationHeader 
        organizationName={job.organization?.name}
        organizationLogo={job.organization?.logo}
        size="sm"
      />
      
      <div className="container mx-auto px-4 py-6 md:py-8 space-y-6 md:space-y-8">
        {/* Job Header */}
        <div>
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2 min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold text-balance break-words">{job.title}</h1>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-muted-foreground">
                {job.organization?.name && (
                  <div className="flex items-center gap-2 min-w-0">
                    <Building2 className="h-4 w-4 shrink-0" />
                    <span className="font-medium truncate">{job.organization.name}</span>
                  </div>
                )}
                {job.location && (
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span className="truncate">{job.location}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 md:items-end shrink-0">
              <Badge
                variant={job.stage?.toLowerCase() === "active" ? "default" : "secondary"}
                className="w-fit"
              >
                {job.stage || "Unknown"}
              </Badge>
              {job.expiryDate && (() => {
                const d = new Date(job.expiryDate)
                if (!isNaN(d.getTime())) {
                  return (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4 shrink-0" />
                      <span className={isExpired ? "text-destructive" : ""}>
                        {dictionary.jobs.apply.expiresIn} {formatDistanceToNow(d, { addSuffix: true })}
                      </span>
                    </div>
                  )
                }
                return null
              })()}
            </div>
          </div>
        </div>

      <div className="grid gap-6 md:gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6 min-w-0">
          {/* Job Description */}
          {job.description && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                  <FileText className="h-5 w-5 shrink-0" />
                  {dictionary.jobs.apply.jobDescription}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className='prose prose-sm max-w-none leading-relaxed overflow-hidden break-words job-description-content'
                  dangerouslySetInnerHTML={{ __html: job.description || '' }}
                />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6 min-w-0">
          {/* Apply Button */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg md:text-xl">{dictionary.jobs.apply.title}</CardTitle>
              <CardDescription className="text-sm">{dictionary.jobs.apply.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <ApplicationDialog 
                jobId={job.id} 
                jobTitle={job.title} 
                organizationId={job.organizationId}
                questionnaires={jobQuestions.success ? jobQuestions.data?.questionnaires : []}
                questionnaireEnabled={jobQuestions.success ? jobQuestions.data?.questionnaireEnabled : false}
                translations={dictionary.jobs.apply.applicationDialog}
              >
                <Button className="w-full" size="lg" disabled={isExpired}>
                  <Send className="h-4 w-4 mr-2 shrink-0" />
                  <span className="truncate">{isExpired ? dictionary.jobs.apply.positionExpired : dictionary.jobs.apply.applyNow}</span>
                </Button>
              </ApplicationDialog>
            </CardContent>
          </Card>

          {/* Skills */}
          {skills.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                  <Tag className="h-5 w-5 shrink-0" />
                  {dictionary.jobs.apply.requiredSkills}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <Badge key={index} variant="secondary" className="break-words whitespace-normal text-wrap max-w-full">
                      {typeof skill === 'object' && skill !== null ? (skill as any).name || JSON.stringify(skill) : String(skill)}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Job Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg md:text-xl">{dictionary.jobs.apply.jobDetails}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {job.jobType && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 shrink-0">
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{dictionary.jobs.apply.jobType}</span>
                  </div>
                  <Badge variant="outline" className="break-words whitespace-normal text-wrap max-w-full">
                    {job.jobType}
                  </Badge>
                </div>
              )}

              {job.jobCategory && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 shrink-0">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{dictionary.jobs.apply.category}</span>
                  </div>
                  <Badge variant="outline" className="break-words whitespace-normal text-wrap max-w-full">
                    {job.jobCategory}
                  </Badge>
                </div>
              )}

              {job.joiningDate && (() => {
                const jd = new Date(job.joiningDate)
                if (!isNaN(jd.getTime())) {
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 shrink-0">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{dictionary.jobs.apply.startDate}</span>
                      </div>
                      <span className="text-sm text-muted-foreground break-words">
                        {format(jd, "MMM dd, yyyy")}
                      </span>
                    </div>
                  )
                }
                return null
              })()}

              <Separator />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 shrink-0">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{dictionary.jobs.apply.posted}</span>
                </div>
                <span className="text-sm text-muted-foreground break-words">
                  {(() => {
                    const createdAtDate = job.createdAt ? new Date(job.createdAt) : null
                    if (createdAtDate && !isNaN(createdAtDate.getTime())) {
                      return formatDistanceToNow(createdAtDate, { addSuffix: true })
                    }
                    return dictionary.jobs.apply.unknown
                  })()}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </>
  )
}
