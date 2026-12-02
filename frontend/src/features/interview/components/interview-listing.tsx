import { interviewCache } from "@/lib/searchparams"
import { InterviewTable } from "./interview-table"
import { getAllInterviewDates } from "@/lib/actions/interview"




export default async function InterviewListingPage() {
  // Get search params from cache with error handling
  const page = interviewCache.get("page") || 1
  const search = interviewCache.get("search") || undefined
  const pageLimit = interviewCache.get("pageSize") || 10
  const status = interviewCache.get("status") || undefined
  const jobId = interviewCache.get("jobId") || undefined
  const interviewType = interviewCache.get("interviewType") || undefined
  const scheduledDateTime = interviewCache.get("scheduledDateTime") || undefined
  const sortBy = interviewCache.get("sortBy") || undefined
  const sortOrder = interviewCache.get("sortOrder") || undefined

  const filters = {
    page: Math.max(1, page),
    pageSize: Math.min(100, Math.max(1, pageLimit)),
    search: search?.trim(),
    status,
    jobId: jobId ? Number(jobId) : undefined,
    interviewType,
    scheduledDateTime, // date-range filter
    sortBy,
    sortOrder,
  }

  console.log("Interview filters being sent:", filters)

  const data = await getAllInterviewDates(filters)
  console.log("Integration status log:", data)

  // Handle different response structures
  const totalInterviews = data?.pagination?.total ?? data?.total ?? 0
  const interviews = data?.interviews ?? data?.data ?? []

  return (
      <InterviewTable data={interviews} totalItems={totalInterviews} />
  )
}
