import { StageType } from '@/types/job';

export const categoryOptions = [
  { label: 'Enterprise', value: 'ENTERPRISE' },
  { label: 'Startup', value: 'STARTUP' },
  { label: 'Government', value: 'GOVERNMENT' },
  { label: 'Nonprofit', value: 'NONPROFIT' },
  { label: 'Educational', value: 'EDUCATIONAL' },
  { label: 'Other', value: 'OTHER' }
];

export const industryOptions = [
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

export const CANDIDATE_STAGE_OPTIONS = [
  { label: 'Applied', value: 'APPLIED' },
  { label: 'Screened', value: 'SCREENED' },
  { label: 'Shortlisted', value: 'SHORTLISTED' },
  { label: 'Hold', value: 'HOLD' },
  { label: 'Interview Scheduled', value: 'INTERVIEW_SCHEDULED' },
  { label: 'Interview Completed', value: 'INTERVIEW_COMPLETED' },
  { label: 'Follow Up', value: 'FOLLOW_UP' },
  { label: 'Offer Sent', value: 'OFFER_SENT' },
  { label: 'Offer Accepted', value: 'OFFER_ACCEPTED' },
  { label: 'Offer Extended', value: 'OFFER_EXTENDED' },
  { label: 'Offer Declined', value: 'OFFER_DECLINED' },
  { label: 'Offer Ghost', value: 'OFFER_GHOST' },
  { label: 'Negotiation', value: 'NEGOTIATION' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Hired', value: 'HIRED' },
  { label: 'Failed', value: 'FAILED' }
];

export const CANDIDATE_RISK_OPTIONS = [
  { label: 'Unknown', value: 'UNKNOWN' },
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' }
];

export const JOB_STAGE_OPTIONS = [
  { label: 'Draft', value: StageType.DRAFT },
  { label: 'Approval Draft', value: StageType.REQUEST_DRAFT },
  { label: 'Awaiting Approval', value: StageType.REQUEST_PENDING },
  { label: 'Approved', value: StageType.REQUEST_APPROVED },
  { label: 'Rejected', value: StageType.REQUEST_REJECTED },
  { label: 'Published', value: StageType.PUBLISHED },
  { label: 'Closed', value: StageType.CLOSED },
  { label: 'Archived', value: StageType.ARCHIVED }
];
