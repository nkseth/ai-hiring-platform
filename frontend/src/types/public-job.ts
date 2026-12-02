export type PublicJobs = {
  id: number
  title: string
  description: string | null
  location: string | null
  jobType: string | null
  jobCategory: string | null
  skills: string[] // normalized to array
  stage: string
  joiningDate: string | null // formatted "YYYY-MM-DD"
  expiryDate: string | null // formatted "YYYY-MM-DD"
  createdAt: string // ISO string
  updatedAt: string // ISO string
  organizationId?: number
  organization?: {
    name: string
    logo?: string
  }
}

export type PublicJobsResponse = {
  jobs: PublicJobs[]
  totalCount: number
  totalPages: number
  currentPage: number
  pageSize: number
}
