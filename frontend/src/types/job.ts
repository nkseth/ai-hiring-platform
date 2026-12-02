export interface Job {
  id: number;
  title: string;
  description: string;
  location: string;
  salaryMax: number;
  salaryMin: number;
  type: string;
  skills: string[];
  maxEducation: number;
  stage: StageType;
  joiningDate: string;
  expiryDate: string;
  resumesId: number;
  organizationId: number;
  closeReason: string;
  totalOpening: number;
  totalCount: number;
  totalProcessed: number;
  unprocessed: any;
  aiOrder: any;
  jobType: string;
  jobCategory: string;
  jobIndustry: string;
  createdBy: number;
  jobEmail?: string;
}

export interface JobsResponse {
  jobs: Job[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface JobFormData {
  title: string;
  description: string;
  location: string;
  salaryMax: number;
  salaryMin: number;
  type: string;
  skills: string[];
  maxEducation: number;
  joiningDate: string;
  expiryDate: string;
  totalOpening: number;
  jobType: string;
  jobCategory: string;
  jobIndustry: string;
}

export enum StageType {
  DRAFT = 'DRAFT',
  REQUEST_DRAFT = 'REQUEST_DRAFT',       // Job request in draft state
  REQUEST_PENDING = 'REQUEST_PENDING',   // Job request submitted for review
  REQUEST_APPROVED = 'REQUEST_APPROVED', // Job request approved, ready to publish
  REQUEST_REJECTED = 'REQUEST_REJECTED', // Job request rejected
  PUBLISHED = 'PUBLISHED',
  CLOSED = 'CLOSED',
  ARCHIVED = 'ARCHIVED'
}

export const JOB_TYPE_OPTIONS = [
  { label: 'Full-time', value: 'FULL_TIME' },
  { label: 'Part-time', value: 'PART_TIME' },
  { label: 'Contract', value: 'CONTRACT' },
  { label: 'Temporary', value: 'TEMPORARY' },
  { label: 'Internship', value: 'INTERNSHIP' },
  { label: 'Volunteer', value: 'VOLUNTEER' }
];

export const JOB_CATEGORY_OPTIONS = [
  { label: 'Engineering', value: 'ENGINEERING' },
  { label: 'Design', value: 'DESIGN' },
  { label: 'Marketing', value: 'MARKETING' },
  { label: 'Sales', value: 'SALES' },
  { label: 'Customer Support', value: 'CUSTOMER_SUPPORT' },
  { label: 'Finance', value: 'FINANCE' },
  { label: 'Human Resources', value: 'HUMAN_RESOURCES' },
  { label: 'Legal', value: 'LEGAL' },
  { label: 'Operations', value: 'OPERATIONS' },
  { label: 'Product', value: 'PRODUCT' },
  { label: 'Other', value: 'OTHER' }
];

export const JOB_INDUSTRY_OPTIONS = [
  { label: 'Technology', value: 'TECHNOLOGY' },
  { label: 'Healthcare', value: 'HEALTHCARE' },
  { label: 'Finance', value: 'FINANCE' },
  { label: 'Education', value: 'EDUCATION' },
  { label: 'Retail', value: 'RETAIL' },
  { label: 'Manufacturing', value: 'MANUFACTURING' },
  { label: 'Media', value: 'MEDIA' },
  { label: 'Transportation', value: 'TRANSPORTATION' },
  { label: 'Energy', value: 'ENERGY' },
  { label: 'Agriculture', value: 'AGRICULTURE' },
  { label: 'Construction', value: 'CONSTRUCTION' },
  { label: 'Hospitality', value: 'HOSPITALITY' },
  { label: 'Other', value: 'OTHER' }
];

export const EDUCATION_LEVEL_OPTIONS = [
  { label: 'High School', value: 1 },
  { label: "Associate's Degree", value: 2 },
  { label: "Bachelor's Degree", value: 3 },
  { label: "Master's Degree", value: 4 },
  { label: 'Doctorate', value: 5 }
];
