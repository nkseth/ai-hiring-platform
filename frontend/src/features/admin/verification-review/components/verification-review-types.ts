export interface VerificationRequestDetails {
  verificationRequest: {
    id: number;
    organizationId: number;
    status:
      | 'PENDING'
      | 'UNDER_REVIEW'
      | 'APPROVED'
      | 'REJECTED'
      | 'RESUBMITTED';
    submittedAt: string;
    reviewedAt: string | null;
    rejectionReason: string | null;
    requiredDocuments: RequiredDocumentWithUpload[];
    organization: {
      id: number;
      name: string;
      email: string;
      domain: string;
      category: string;
      industry: string;
      country: string;
      verified: boolean;
      creator: {
        firstName: string;
        lastName: string;
        email: string;
      };
      maintainer: {
        firstName: string;
        lastName: string;
        email: string;
      };
    };
    currency: any;
    reviewer: any;
    documentReviews: DocumentReview[];
  };
  availableCurrencies: Array<{
    currencyId: number;
    currency: string;
    defaultRate: number;
  }>;
  documentStats: {
    total: number;
    approved: number;
    rejected: number;
    pending: number;
  };
  canApproveRequest: boolean;
  allDocumentsReviewed: boolean;
}

export interface RequiredDocumentWithUpload {
  name: string;
  uploaded: {
    filename: string;
    uploadedAt: string;
  };
  isRequired: boolean;
  description: string;
  allowedFormats: string[];
}

export interface DocumentReview {
  id: number;
  documentName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  reviewedAt: string | null;
  attachment: {
    id: number;
    attachmentName: string;
    attachmentPath: string;
    attachmentSize: number;
    contentType: string | null;
    createdAt: string;
  };
  reviewer: any;
}

export interface FileAccessResponse {
  url: string;
}
