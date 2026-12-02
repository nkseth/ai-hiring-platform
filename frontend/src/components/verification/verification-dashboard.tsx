import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import PageContainer from '@/components/layout/page-container';
import { PageHeader } from './page-header';
import { 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  XCircle 
} from 'lucide-react';
import { VerificationDashboardProps } from './types';
import { ProgressCards } from './progress-cards';
import { DocumentList } from './document-list';
import { VerificationTimeline } from './verification-timeline';
import { RefreshButton } from './refresh-button';

const getStatusColor = (status: string) => {
  switch (status) {
    case 'APPROVED':
      return 'bg-emerald-500';
    case 'REJECTED':
      return 'bg-red-500';
    case 'IN_REVIEW':
      return 'bg-blue-500';
    case 'PENDING':
    default:
      return 'bg-amber-500';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'APPROVED':
      return <CheckCircle className="h-5 w-5 text-white" />;
    case 'REJECTED':
      return <XCircle className="h-5 w-5 text-white" />;
    case 'IN_REVIEW':
      return <Clock className="h-5 w-5 text-white" />;
    case 'PENDING':
    default:
      return <AlertTriangle className="h-5 w-5 text-white" />;
  }
};

const getStatusMessage = (status: string) => {
  switch (status) {
    case 'APPROVED':
      return 'Your organization has been verified successfully.';
    case 'REJECTED':
      return 'Your verification request was rejected. Please review the feedback and resubmit.';
    case 'IN_REVIEW':
      return 'Your documents are currently being reviewed by our verification team.';
    case 'PENDING':
    default:
      return 'Your verification request is pending review.';
  }
};

export const VerificationDashboard = ({ status, onRefresh }: VerificationDashboardProps) => {
  return (
    <PageContainer>
      <div className="w-full">
        <PageHeader
          title="Organization Verification"
          description="Track the progress of your organization verification"
        />

        {/* Status Overview */}
        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full ${getStatusColor(
                    status.status
                  )}`}
                >
                  {getStatusIcon(status.status)}
                </div>
                Verification Status
              </CardTitle>
              <div className="flex items-center gap-3">
                <Badge
                  variant={status.status === 'APPROVED' ? 'default' : 'secondary'}
                  className={`${getStatusColor(status.status)} text-white`}
                >
                  {status.status.replace('_', ' ')}
                </Badge>
                <RefreshButton onRefresh={onRefresh} />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">{getStatusMessage(status.status)}</p>
            {status.verificationRequest?.submittedAt && (
              <p className="mt-2 text-sm text-gray-500">
                Submitted on{' '}
                {new Date(status.verificationRequest.submittedAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Progress Cards */}
        <div className="mt-6">
          <ProgressCards status={status} />
        </div>

        {/* Documents and Timeline */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <DocumentList
            documents={status.verificationRequest?.businessDocuments || []}
            verificationStatus={status.status}
          />
          <VerificationTimeline status={status} />
        </div>
      </div>
    </PageContainer>
  );
};
