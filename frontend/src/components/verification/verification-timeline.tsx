import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  FileText, 
  Eye, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  XCircle 
} from 'lucide-react';
import { VerificationTimelineProps } from './types';

export const VerificationTimeline = ({ status }: VerificationTimelineProps) => {
  const hasVerificationRequest = status.verificationRequest;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Verification Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        {hasVerificationRequest ? (
          <div className="space-y-6">
            {/* Timeline Item: Submission */}
            <div className="group relative flex items-start gap-4">
              <div className="flex flex-shrink-0 flex-col items-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg ring-4 ring-blue-50">
                  <FileText className="h-5 w-5 text-white" />
                </div>
                {(status.verificationRequest.reviewHistory?.length > 0 || 
                  status.status === 'APPROVED') && (
                  <div className="mt-2 h-6 w-0.5 bg-gray-200"></div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">Documents Submitted</h3>
                  <Badge variant="default" className="bg-blue-500 text-xs">
                    Completed
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  Business verification documents have been uploaded and submitted for review.
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Submitted on{' '}
                  {new Date(status.verificationRequest.submittedAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>

            {/* Timeline Items: Review History */}
            {status.verificationRequest.reviewHistory?.map((review: any, index: number) => (
              <div key={index} className="group relative flex items-start gap-4">
                <div className="flex flex-shrink-0 flex-col items-center">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full shadow-lg ring-4 ${
                    review.status === 'APPROVED'
                      ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 ring-emerald-50'
                      : review.status === 'REJECTED'
                      ? 'bg-gradient-to-br from-red-500 to-red-600 ring-red-50'
                      : 'bg-gradient-to-br from-amber-500 to-amber-600 ring-amber-50'
                  }`}>
                    {review.status === 'APPROVED' ? (
                      <CheckCircle className="h-5 w-5 text-white" />
                    ) : review.status === 'REJECTED' ? (
                      <XCircle className="h-5 w-5 text-white" />
                    ) : (
                      <Eye className="h-5 w-5 text-white" />
                    )}
                  </div>
                  {(index < status.verificationRequest.reviewHistory.length - 1 || 
                    status.status === 'APPROVED') && (
                    <div className="mt-2 h-6 w-0.5 bg-gray-200"></div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">
                      {review.status === 'APPROVED'
                        ? 'Documents Approved'
                        : review.status === 'REJECTED'
                        ? 'Documents Rejected'
                        : 'Under Review'}
                    </h3>
                    <Badge
                      variant={
                        review.status === 'APPROVED'
                          ? 'default'
                          : review.status === 'REJECTED'
                          ? 'destructive'
                          : 'secondary'
                      }
                      className={`text-xs ${
                        review.status === 'APPROVED' ? 'bg-emerald-500' : ''
                      }`}
                    >
                      {review.status === 'APPROVED'
                        ? 'Approved'
                        : review.status === 'REJECTED'
                        ? 'Rejected'
                        : 'In Review'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    {review.status === 'APPROVED'
                      ? 'Your business documents have been approved by our verification team.'
                      : review.status === 'REJECTED'
                      ? 'Your documents were rejected. Please review the feedback and resubmit.'
                      : 'Your documents are currently being reviewed by our team.'}
                  </p>
                  {review.rejectionReason && (
                    <div className="mt-2 rounded-md border border-red-200 bg-red-50 p-3">
                      <p className="text-xs text-red-700">
                        <strong>Rejection Reason:</strong> {review.rejectionReason}
                      </p>
                    </div>
                  )}
                  <p className="mt-2 text-xs text-gray-500">
                    Reviewed on{' '}
                    {new Date(review.reviewedAt as string).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            ))}

            {/* Timeline Item: Final Status */}
            {status.status === 'APPROVED' && (
              <div className="group relative flex items-start gap-4">
                <div className="flex flex-shrink-0 flex-col items-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg ring-4 ring-emerald-50">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">Organization Verified</h3>
                    <Badge variant="default" className="bg-emerald-500 text-xs">
                      Completed
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    Congratulations! Your organization has been successfully verified.
                  </p>
                  <p className="mt-2 text-xs text-gray-500">
                    Completed on{' '}
                    {new Date(status.verificationRequest.reviewedAt as string).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-muted-foreground flex flex-col items-center justify-center py-8 text-center">
            <AlertTriangle className="mb-2 h-12 w-12 text-amber-500" />
            <p className="text-lg font-semibold">No verification timeline available</p>
            <p className="text-sm">The verification process has not started yet.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
