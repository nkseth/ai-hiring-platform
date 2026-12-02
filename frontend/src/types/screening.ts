export interface Screening {
  id: number
  candidateId: number
  candidateName: string
  candidateEmail: string
  candidatePhone?: string
  jobId: number
  jobTitle: string
  jobCreator?: {
    id: number
    name: string
    email: string
  }
  stageId: number
  stageName: string
  stageType: string
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELED' | 'CANCELLED' | 'RESCHEDULED' | 'NO_SHOW' | 'IN_PROGRESS' | 'FAILED'
  scheduledAt: string
  startedAt?: string
  completedAt?: string
  duration?: number
  reschedulingInfo?: {
    reason?: string
    urgencyLevel?: 'low' | 'medium' | 'high'
    suggestedDate?: string
    rescheduledBy?: string
    rescheduledAt?: string
  }
  createdAt: string
  updatedAt: string
  // Legacy fields for backward compatibility
  scheduledDateTime?: string
  type?: 'AI_SCREENING' | 'MANUAL_SCREENING' | 'PHONE_SCREENING'
  meetingLink?: string
  timezone?: string
  notes?: string
  country?: string
  attemptId?: number
  countryCode?: string
  rescheduleCount?: number
  lastRescheduledAt?: string
  cancelledAt?: string
  cancelReason?: string
  rescheduleReason?: string
}

export interface ScreeningFilters {
  page?: number
  pageSize?: number
  search?: string
  scheduledDateTimeFrom?: string
  scheduledDateTimeTo?: string
  jobId?: string
  countryCode?: string
  country?: string
  status?: string
  type?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface RescheduleScreeningData {
  scheduledDateTime: string
  reason: string
  urgencyLevel?: 'low' | 'medium' | 'high'
  suggestedDate?: string
}

export interface CancelScreeningData {
  reason: string
}

export interface CancelScheduledCallData {
  reason: string
}

export interface ScheduledCallResponse {
  attemptId: number
  candidateId: number
  candidateName: string
  jobId: number
  jobTitle: string
  scheduledAt?: string
  status: string
  reason: string
  queueJobCancelled: boolean
}