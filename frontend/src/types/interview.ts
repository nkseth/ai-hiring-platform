export interface Interview {
  id: number
  candidateId: number
  organizationId: number
  eventId: string | null
  createdBy: number
  interviewType: "manual" | "google" | "microsoft"
  jobId: number
  status: string
  metadata: {
    type: string
    jobId: number
    title: string
    status: string
    duration: number
    meetLink?: string
    timezone: string
    createdBy: number
    candidateId: number
    description?: string
    recallBotId?: string
    candidateName: string
    interviewType: string
    interviewerId: number
    candidateEmail: string
    organizationId: number
    recallBotStatus?: string
    organizationName: string
    participantEmails: string[]
    scheduledDateTime: string
  }
  createdAt: string
  updatedAt: string
  attemptId: number
  recallBotId?: string
  recallBotStatus?: string
  recallBotScheduledAt?: string
  participantEmails?: string[]
  candidateEmail?: string
  candidateName?: string
  jobTitle?: string
  timezone?: string
  scheduledDateTime?: string
}

export interface InterviewData {
  interviews: Interview[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
  counts: {
    total: number
    manual: number
    google: number
  }
}
