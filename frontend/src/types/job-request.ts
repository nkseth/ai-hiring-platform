export enum JobRequestStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED'
}

export interface JobRequest {
  id: number;
  title: string;
  description: string;
  criticalInstructions?: string;
  location: string;
  salaryMax?: number;
  salaryMin?: number;
  skills: string[];
  maxEducation?: string;
  status: JobRequestStatus;
  stage?: string; // Stage field from Jobs table
  joiningDate: string;
  expiryDate: string;
  totalOpening?: number;
  jobType: string;
  jobCategory: string;
  jobIndustry: string;
  jobLanguage?: string;
  jobCurrency?: string;
  orgHiringFlowId?: number;
  assessmentId?: number;
  questionnaireEnabled: boolean;
  requestNote?: string;
  reviewNote?: string;
  rejectionReason?: string;
  requestedBy?: number;
  reviewedBy?: number;
  reviewedAt?: string;
  publishedJobId?: number;
  createdBy: number;
  organizationId: number;
  createdAt: string;
  updatedAt: string;
  requester?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  reviewer?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  jobSettings?: JobRequestSetting[];
}

export interface JobRequestSetting {
  id?: number;
  jobRequestId?: number;
  settingType: string;
  autoStartProgress: boolean;
  autoPassScore: number;
}

export interface JobRequestsResponse {
  jobRequests: JobRequest[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const JOB_REQUEST_STATUS_OPTIONS = [
  { label: 'Draft', value: JobRequestStatus.DRAFT },
  { label: 'Awaiting Approval', value: JobRequestStatus.PENDING },
  { label: 'Under Review', value: JobRequestStatus.UNDER_REVIEW },
  { label: 'Approved', value: JobRequestStatus.APPROVED },
  { label: 'Rejected', value: JobRequestStatus.REJECTED },
  { label: 'Published', value: JobRequestStatus.PUBLISHED },
  { label: 'Cancelled', value: JobRequestStatus.CANCELLED }
];
