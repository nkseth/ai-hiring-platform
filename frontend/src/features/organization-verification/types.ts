export type Attachment = {
  id: number;
  attachmentName: string;
  attachmentPath: string;
  attachmentSize: number;
  contentType: string;
  createdAt: string;
};

export type DocumentReview = {
  id: number;
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'RESUBMITTED';
  rejectionReason: string | null;
  reviewedAt?: string;
  submittedAt: string;
  attachment: Attachment;
};

export type RequiredDocument = {
  id: number;
  name: string;
  description: string;
  allowedFormats: string[];
  isRequired: boolean;
  displayOrder: number;
  status:
    | 'NOT_SUBMITTED'
    | 'PENDING'
    | 'UNDER_REVIEW'
    | 'APPROVED'
    | 'REJECTED'
    | 'RESUBMITTED';
  latestReview: DocumentReview | null;
  allReviews: DocumentReview[];
  availableAttachments: any[];
  canUpload: boolean;
  uploadInstructions: string;
};

export type DocumentUploadState = {
  file: File | null;
  uploading: boolean;
  uploaded: boolean;
  error: string | null;
  attachmentName: string | null;
  uploadProgress: number;
};

export type VerificationFormData = {
  documents: Record<
    number,
    { file?: File; uploaded: boolean; attachmentName?: string }
  >;
};

export type VerificationStatus = {
  requiredDocuments: RequiredDocument[];
  verificationStatus:
    | 'NOT_STARTED'
    | 'PENDING'
    | 'UNDER_REVIEW'
    | 'APPROVED'
    | 'REJECTED'
    | 'RESUBMITTED';
  organizationVerified: boolean;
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
};
