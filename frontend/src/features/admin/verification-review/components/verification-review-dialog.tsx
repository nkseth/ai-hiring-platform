'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Shield,
  Loader2,
  FileText,
  Eye,
  Building,
  Mail,
  Globe,
  User,
  CheckCircle,
  Clock,
  XCircle,
  Check,
  AlertCircle,
  RefreshCw,
  Calendar
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  getVerificationRequestById,
  updateVerificationDocumentStatus,
  updateVerificationStatus
} from '@/lib/actions/admin/verification-request';
import { FileViewerDialog } from './file-viewer-dialog';
import { VerificationApprovalDialog } from './verification-approval-dialog';
import { DocumentStatusPopover } from './document-action';


interface VerificationReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestId: number | null;
}

interface DocumentSubmission {
  id: number;
  documentName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  reviewedAt: string | null;
  submittedAt: string;
  attachment: {
    id: number;
    attachmentName: string;
    attachmentPath: string;
    attachmentSize: number;
    contentType: string | null;
    createdAt: string;
  };
  reviewer: {
    firstName: string;
    lastName: string;
    email: string;
  } | null;
}

interface RequiredDocument {
  id: number;
  name: string;
  description: string;
  allowedFormats: string[];
  isRequired: boolean;
  displayOrder: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  latestSubmission: DocumentSubmission;
  allSubmissions: DocumentSubmission[];
  submissionCount: number;
}

interface VerificationRequestDetails {
  verificationRequest: {
    id: number;
    organizationId: number;
    status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'RESUBMITTED';
    submittedAt: string;
    reviewedAt: string | null;
    rejectionReason: string | null;
    requiredDocuments: Array<{
      name: string;
      uploaded: {
        filename: string;
        uploadedAt: string;
      };
      isRequired: boolean;
      description: string;
      allowedFormats: string[];
    }>;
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
    documentReviews: Array<{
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
      reviewer: {
        firstName: string;
        lastName: string;
        email: string;
      } | null;
    }>;
  };
  requiredDocuments: RequiredDocument[];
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
  requiredDocumentStats: {
    total: number;
    required: number;
    optional: number;
    submitted: number;
    approved: number;
    rejected: number;
    pending: number;
    notSubmitted: number;
  };
  reviewStatus: string;
  nextAction: string;
  canApproveRequest: boolean;
  allDocumentsReviewed: boolean;
  allRequiredDocumentsSubmitted: boolean;
  allRequiredDocumentsApproved: boolean;
}

export function VerificationReviewDialog({
  open,
  onOpenChange,
  requestId
}: VerificationReviewDialogProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<VerificationRequestDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileViewerOpen, setFileViewerOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<DocumentSubmission | null>(null);
  const [verificationApprovalOpen, setVerificationApprovalOpen] = useState(false);
  const [processingAction, setProcessingAction] = useState(false);

  const fetchVerificationRequest = useCallback(async () => {
    if (!requestId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getVerificationRequestById(requestId);
      setData(response);
    } catch (err) {
      setError('Failed to load verification request');
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    if (open && requestId) {
      fetchVerificationRequest();
    }
  }, [open, requestId, fetchVerificationRequest]);

  const handleViewDocument = (document: DocumentSubmission) => {
    setSelectedDocument(document);
    setFileViewerOpen(true);
  };

  const handleDocumentStatusChange = async (
    document: DocumentSubmission,
    status: 'APPROVED' | 'REJECTED',
    rejectionReason?: string
  ) => {
    if (!data) return;
    setProcessingAction(true);
    try {
      const payload = {
        status,
        rejectionReason: status === 'REJECTED' ? rejectionReason : null
      };
      await updateVerificationDocumentStatus(
        data.verificationRequest.id,
        document.id,
        payload
      );
      await fetchVerificationRequest();
    } catch (err) {
      setError('Failed to update document status');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleVerificationApproval = () => {
    setVerificationApprovalOpen(true);
  };

  const handleConfirmVerificationApproval = async (
    currencyId: number,
    rejectionReason?: string
  ) => {
    if (!data) return;
    setProcessingAction(true);
    try {
      const payload = {
        status: 'APPROVED' as const,
        rejectionReason: rejectionReason || null,
        currencyId
      };
      await updateVerificationStatus(data.verificationRequest.id, payload);
      await fetchVerificationRequest();
      setVerificationApprovalOpen(false);
    } catch (err) {
      setError('Failed to update verification status');
    } finally {
      setProcessingAction(false);
    }
  };

  // Combine all documents from both sources, avoiding duplicates
  const allDocuments = React.useMemo(() => {
    if (!data) return [];
    
    const documents: DocumentSubmission[] = [];
    const seenIds = new Set<number>();
    
    // Add documents from documentReviews (newer API structure)
    if (data.verificationRequest.documentReviews && data.verificationRequest.documentReviews.length > 0) {
      data.verificationRequest.documentReviews.forEach(doc => {
        if (!seenIds.has(doc.id)) {
          seenIds.add(doc.id);
          documents.push({
            ...doc,
            submittedAt: doc.attachment?.createdAt || new Date().toISOString() // Ensure submittedAt exists
          });
        }
      });
    }
    
    // Add documents from requiredDocuments (legacy structure) only if not already added
    if (data.requiredDocuments && data.requiredDocuments.length > 0) {
      data.requiredDocuments.forEach(reqDoc => {
        if (reqDoc.latestSubmission && !seenIds.has(reqDoc.latestSubmission.id)) {
          seenIds.add(reqDoc.latestSubmission.id);
          documents.push({
            ...reqDoc.latestSubmission,
            documentName: reqDoc.name
          });
        }
      });
    }
    
    return documents;
  }, [data]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle className='h-4 w-4 text-emerald-600' />;
      case 'REJECTED':
        return <XCircle className='h-4 w-4 text-rose-600' />;
      case 'PENDING':
        return <Clock className='h-4 w-4 text-amber-600' />;
      case 'RESUBMITTED':
        return <RefreshCw className='h-4 w-4 text-blue-600' />;
      default:
        return <Clock className='h-4 w-4 text-muted-foreground' />;
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'default' as const;
      case 'REJECTED':
        return 'destructive' as const;
      case 'PENDING':
        return 'secondary' as const;
      case 'RESUBMITTED':
        return 'outline' as const;
      default:
        return 'outline' as const;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (
      Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (!data) return null;
  const { verificationRequest, documentStats } = data;
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className='flex h-[95vh] w-[95vw] max-w-[95vw] flex-col overflow-hidden lg:max-w-6xl xl:max-w-[75vw]'>
          <DialogHeader className='flex-shrink-0 border-b pb-4'>
            <div className='flex items-start justify-between'>
              <div className='flex items-center gap-3'>
                <div className='rounded-lg bg-primary/10 p-2'>
                  <Shield className='h-6 w-6 text-primary' />
                </div>
                <div>
                  <DialogTitle className='text-xl font-semibold'>
                    {verificationRequest.organization.name}
                  </DialogTitle>
                  <DialogDescription className='text-sm text-muted-foreground'>
                    Organization verification review • ID: {verificationRequest.id}
                  </DialogDescription>
                </div>
              </div>
              <div className='flex items-center gap-2'>
                {getStatusIcon(verificationRequest.status)}
                <Badge variant={getStatusVariant(verificationRequest.status)} className='text-sm px-3 py-1'>
                  {verificationRequest.status.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          </DialogHeader>

          <div className='flex-1 overflow-hidden'>
            <ScrollArea className='h-full'>
              <div className='p-6 space-y-6'>
                {/* Quick Stats */}
                <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
                  <Card className='border border-border/50'>
                    <CardContent className='p-4'>
                      <div className='flex items-center justify-between'>
                        <div>
                          <p className='text-sm text-muted-foreground'>Submitted</p>
                          <p className='text-lg font-semibold'>{formatDate(verificationRequest.submittedAt)}</p>
                        </div>
                        <Calendar className='h-4 w-4 text-muted-foreground' />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className='border border-border/50'>
                    <CardContent className='p-4'>
                      <div className='flex items-center justify-between'>
                        <div>
                          <p className='text-sm text-muted-foreground'>Documents</p>
                          <p className='text-lg font-semibold'>{allDocuments.length} Total</p>
                        </div>
                        <FileText className='h-4 w-4 text-muted-foreground' />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className='border border-border/50'>
                    <CardContent className='p-4'>
                      <div className='flex items-center justify-between'>
                        <div>
                          <p className='text-sm text-muted-foreground'>Approved</p>
                          <p className='text-lg font-semibold text-green-600'>{documentStats.approved}</p>
                        </div>
                        <CheckCircle className='h-4 w-4 text-green-600' />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className='border border-border/50'>
                    <CardContent className='p-4'>
                      <div className='flex items-center justify-between'>
                        <div>
                          <p className='text-sm text-muted-foreground'>Pending</p>
                          <p className='text-lg font-semibold text-amber-600'>{documentStats.pending}</p>
                        </div>
                        <Clock className='h-4 w-4 text-amber-600' />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Approval Section */}
                {data.allRequiredDocumentsApproved &&
                  data.canApproveRequest &&
                  verificationRequest.status !== 'APPROVED' && (
                    <Card className='border border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950'>
                      <CardContent className='p-4'>
                        <div className='flex items-center justify-between'>
                          <div className='flex items-center gap-3'>
                            <CheckCircle className='h-8 w-8 text-green-600' />
                            <div>
                              <p className='font-semibold text-green-900 dark:text-green-100'>
                                Ready for Approval
                              </p>
                              <p className='text-sm text-green-700 dark:text-green-300'>
                                All required documents have been approved
                              </p>
                            </div>
                          </div>
                          <Button
                            onClick={handleVerificationApproval}
                            className='bg-green-600 hover:bg-green-700'
                            disabled={processingAction}
                          >
                            {processingAction ? (
                              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            ) : (
                              <Check className='mr-2 h-4 w-4' />
                            )}
                            Approve Verification
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                {/* Tabs Section */}
                <Tabs defaultValue='documents' className='w-full'>
                  <TabsList className='grid w-full grid-cols-2'>
                    <TabsTrigger value='organization' className='flex items-center gap-2'>
                      <Building className='h-4 w-4' />
                      Organization
                    </TabsTrigger>
                    <TabsTrigger value='documents' className='flex items-center gap-2'>
                      <FileText className='h-4 w-4' />
                      Documents ({allDocuments.length})
                    </TabsTrigger>
                  </TabsList>

                  {/* Organization Tab */}
                  <TabsContent value='organization' className='mt-6'>
                    <Card>
                      <CardHeader>
                        <CardTitle className='flex items-center gap-2'>
                          <Building className='h-5 w-5' />
                          Organization Details
                        </CardTitle>
                      </CardHeader>
                      <CardContent className='space-y-6'>
                        <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
                          <div className='space-y-4'>
                            <div className='space-y-2'>
                              <label className='text-sm font-medium text-muted-foreground'>Organization Name</label>
                              <p className='text-lg font-semibold'>{verificationRequest.organization.name}</p>
                            </div>
                            <div className='space-y-2'>
                              <label className='text-sm font-medium text-muted-foreground'>Email</label>
                              <div className='flex items-center gap-2'>
                                <Mail className='h-4 w-4 text-muted-foreground' />
                                <span>{verificationRequest.organization.email}</span>
                              </div>
                            </div>
                            <div className='space-y-2'>
                              <label className='text-sm font-medium text-muted-foreground'>Domain</label>
                              <div className='flex items-center gap-2'>
                                <Globe className='h-4 w-4 text-muted-foreground' />
                                <span>{verificationRequest.organization.domain}</span>
                              </div>
                            </div>
                          </div>
                          <div className='space-y-4'>
                            <div className='space-y-2'>
                              <label className='text-sm font-medium text-muted-foreground'>Category</label>
                              <Badge variant='outline'>{verificationRequest.organization.category}</Badge>
                            </div>
                            <div className='space-y-2'>
                              <label className='text-sm font-medium text-muted-foreground'>Industry</label>
                              <p>{verificationRequest.organization.industry}</p>
                            </div>
                            <div className='space-y-2'>
                              <label className='text-sm font-medium text-muted-foreground'>Country</label>
                              <p>{verificationRequest.organization.country}</p>
                            </div>
                          </div>
                        </div>
                        <Separator />
                        <div className='space-y-2'>
                          <label className='text-sm font-medium text-muted-foreground'>Creator</label>
                          <div className='flex items-center gap-2'>
                            <User className='h-4 w-4 text-muted-foreground' />
                            <span>{verificationRequest.organization.creator.firstName} {verificationRequest.organization.creator.lastName}</span>
                            <span className='text-muted-foreground'>({verificationRequest.organization.creator.email})</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Documents Tab */}
                  <TabsContent value='documents' className='mt-6'>
                    <Card>
                      <CardHeader>
                        <CardTitle className='flex items-center gap-2'>
                          <FileText className='h-5 w-5' />
                          Documents Review ({allDocuments.length} Total)
                        </CardTitle>
                      </CardHeader>
                      <CardContent className='space-y-4'>
                        {allDocuments.length > 0 ? (
                          allDocuments.map((document, index) => (
                            <Card key={document.id || index} className='border border-border/50 hover:shadow-sm transition-shadow'>
                              <CardContent className='p-4'>
                                <div className='flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4'>
                                  <div className='flex-1 space-y-3'>
                                    <div className='flex items-center gap-3'>
                                      <h4 className='text-lg font-semibold'>{document.documentName}</h4>
                                      <div className='flex items-center gap-2'>
                                        {getStatusIcon(document.status)}
                                        <Badge variant={getStatusVariant(document.status)}>
                                          {document.status}
                                        </Badge>
                                      </div>
                                    </div>
                                    
                                    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm'>
                                      <div className='space-y-1'>
                                        <p className='text-muted-foreground font-medium'>File Name</p>
                                        <p className='font-medium break-all'>
                                          {document.attachment?.attachmentName || 'No file attached'}
                                        </p>
                                      </div>
                                      <div className='space-y-1'>
                                        <p className='text-muted-foreground font-medium'>File Size</p>
                                        <p className='font-medium'>
                                          {document.attachment?.attachmentSize
                                            ? formatFileSize(document.attachment.attachmentSize)
                                            : 'N/A'}
                                        </p>
                                      </div>
                                      <div className='space-y-1'>
                                        <p className='text-muted-foreground font-medium'>Submitted</p>
                                        <p className='font-medium'>{formatDate(document.submittedAt)}</p>
                                      </div>
                                    </div>

                                    {document.reviewedAt && (
                                      <div className='space-y-1'>
                                        <p className='text-muted-foreground text-sm font-medium'>Reviewed</p>
                                        <p className='text-sm'>
                                          {formatDate(document.reviewedAt)}
                                          {document.reviewer && (
                                            <span className='text-muted-foreground ml-1'>
                                              by {document.reviewer.firstName} {document.reviewer.lastName}
                                            </span>
                                          )}
                                        </p>
                                      </div>
                                    )}

                                    {document.rejectionReason && (
                                      <div className='border-destructive/50 rounded-lg border p-3 bg-destructive/5'>
                                        <p className='text-sm'>
                                          <strong>Rejection Reason:</strong> {document.rejectionReason}
                                        </p>
                                      </div>
                                    )}
                                  </div>

                                  <div className='flex flex-col gap-2 lg:ml-4'>
                                    {document.attachment && (
                                      <Button
                                        variant='outline'
                                        size='sm'
                                        onClick={() => handleViewDocument(document)}
                                        className='w-full sm:w-auto'
                                      >
                                        <Eye className='mr-2 h-4 w-4' />
                                        View Document
                                      </Button>
                                    )}

                                    {document.status === 'PENDING' && verificationRequest.status !== 'APPROVED' && (
                                      <DocumentStatusPopover
                                        document={document}
                                        onStatusChange={(status, rejectionReason) =>
                                          handleDocumentStatusChange(document, status, rejectionReason)
                                        }
                                      />
                                    )}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))
                        ) : (
                          <div className='py-12 text-center'>
                            <FileText className='h-12 w-12 text-muted-foreground mx-auto mb-4' />
                            <p className='text-lg font-medium'>No documents found</p>
                            <p className='text-muted-foreground'>No documents have been submitted for this verification request.</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      {/* File Viewer Dialog */}
      {selectedDocument && selectedDocument.attachment && (
        <FileViewerDialog
          open={fileViewerOpen}
          attachmentOrganizationId={data.verificationRequest.organization.id}
          onOpenChange={setFileViewerOpen}
          attachmentPath={selectedDocument.attachment.attachmentPath}
          attachmentName={selectedDocument.attachment.attachmentName}
          contentType={selectedDocument.attachment.contentType}
        />
      )}

      {/* Verification Approval Dialog */}
      {data && (
        <VerificationApprovalDialog
          open={verificationApprovalOpen}
          onOpenChange={setVerificationApprovalOpen}
          verificationRequest={data.verificationRequest}
          availableCurrencies={data.availableCurrencies}
          onConfirm={handleConfirmVerificationApproval}
          loading={processingAction}
        />
      )}
    </>
  );
}