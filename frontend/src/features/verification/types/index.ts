import type { RequiredDocument } from '@/features/organization-verification/types';

export interface Attachment {
  id: number;
  attachmentName: string;
  attachmentPath: string;
  attachmentSize: number;
  contentType: string | null;
  createdAt: string;
}

export interface Reviewer {
  firstName: string;
  lastName: string;
  email: string;
}

export interface DocumentReview {
  id: number;
  documentName: string;
  status: 'APPROVED' | 'REJECTED' | 'PENDING';
  rejectionReason: string | null;
  reviewedAt: string | null;
  attachment: Attachment;
  reviewer: Reviewer | null;
}

export interface Organization {
  name: string;
  country: string;
  verified: boolean;
}

export interface VerificationRequest {
  id: number;
  organizationId: number;
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'RESUBMITTED';
  submittedAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  reviewer: Reviewer | null;
  organization: Organization;
  documentReviews: DocumentReview[];
}

export interface DocumentStats {
  total: number;
  submitted: number;
  approved: number;
  rejected: number;
  pending: number;
  notSubmitted: number;
}

export interface RejectedDocument {
  id: number;
  documentName: string;
  rejectionReason: string;
  reviewedAt: string;
}

export type VerificationStatusType = 
  | 'NOT_STARTED'
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'RESUBMITTED';

export interface VerificationStatus {
  requiredDocuments: RequiredDocument[];
  verificationRequest: VerificationRequest | null;
  documentStats: DocumentStats | null;
  status: VerificationStatusType;
  organizationVerified: boolean;
  rejectedDocuments: RejectedDocument[];
  progress: {
    totalRequired: number;
    submitted: number;
    approved: number;
    rejected: number;
    pending: number;
    notSubmitted: number;
  };
  nextAction: string;
  canUploadAny: boolean;
  canResubmit: boolean;
}

export interface StatusConfig {
  icon: any;
  title: string;
  description: string;
  color: string;
  bgColor: string;
  borderColor: string;
  badge: 'default' | 'secondary' | 'destructive';
}
