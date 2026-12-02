import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  FileText, 
  Download, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  Clock 
} from 'lucide-react';
import { DocumentListProps } from './types';

export const DocumentList = ({ documents, verificationStatus }: DocumentListProps) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case 'REJECTED':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'PENDING':
      case 'IN_REVIEW':
        return <Clock className="h-4 w-4 text-amber-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return (
          <Badge variant="default" className="bg-emerald-500 text-xs">
            Approved
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge variant="destructive" className="text-xs">
            Rejected
          </Badge>
        );
      case 'PENDING':
        return (
          <Badge variant="secondary" className="text-xs">
            Pending
          </Badge>
        );
      case 'IN_REVIEW':
        return (
          <Badge variant="default" className="bg-blue-500 text-xs">
            In Review
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs">
            Unknown
          </Badge>
        );
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Business Documents
        </CardTitle>
      </CardHeader>
      <CardContent>
        {documents && documents.length > 0 ? (
          <div className="space-y-4">
            {documents.map((doc, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div className="flex items-center gap-3">
                  {getStatusIcon(verificationStatus)}
                  <div>
                    <p className="font-medium">{doc.fileName}</p>
                    <p className="text-sm text-gray-500">
                      {(doc.fileSize / 1024 / 1024).toFixed(2)} MB •{' '}
                      Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(verificationStatus)}
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-muted-foreground flex flex-col items-center justify-center py-8 text-center">
            <FileText className="mb-2 h-12 w-12" />
            <p className="text-lg font-semibold">No documents uploaded</p>
            <p className="text-sm">Business documents will appear here once uploaded.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
