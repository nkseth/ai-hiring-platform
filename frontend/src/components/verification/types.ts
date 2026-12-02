export interface VerificationStatus {
  status: 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED';
  verificationRequest: {
    id: string;
    organizationId: string;
    adminUserId: string;
    businessDocuments: any[];
    status: 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED';
    submittedAt: string;
    reviewedAt?: string;
    reviewHistory: any[];
    rejectionReason?: string;
  };
}

export interface VerificationDashboardProps {
  status: VerificationStatus;
  onRefresh: () => void;
}

export interface ProgressCardsProps {
  status: VerificationStatus;
}

export interface DocumentListProps {
  documents: any[];
  verificationStatus: string;
}

export interface VerificationTimelineProps {
  status: VerificationStatus;
}

export interface RefreshButtonProps {
  onRefresh: () => void;
  isLoading?: boolean;
}
