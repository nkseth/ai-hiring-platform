'use client';

import { useState, useEffect, useCallback } from 'react';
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
import { Progress } from '@/components/ui/progress';
import {
  Shield,
  Loader2,
  FileText,
  Eye,
  CheckCircle,
  Clock,
  XCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  DollarSign
} from 'lucide-react';
import {
  getVerificationRequestById,
  updateVerificationDocumentStatus,
  updateVerificationStatus
} from '@/lib/actions/admin/verification-request';
import { FileViewerDialog } from './file-viewer-dialog';
import { DocumentStatusPopover } from './document-action';
import { Label } from '@/components/ui/label';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import { Textarea } from '@/components/ui/textarea';
import useMultistepForm from '@/hooks/use-multistep-form';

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

interface StepperVerificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestId: number | null;
}

// Step 1: Document Review
function DocumentReviewStep({ 
  data, 
  onDocumentStatusChange, 
  onViewDocument
}: {
  data: VerificationRequestDetails;
  onDocumentStatusChange: (document: DocumentSubmission, status: 'APPROVED' | 'REJECTED', rejectionReason?: string) => Promise<void>;
  onViewDocument: (document: DocumentSubmission) => void;
}) {
  const getActualLatestSubmission = (document: RequiredDocument): DocumentSubmission | null => {
    // Check if there are any submissions in allSubmissions
    if (document.allSubmissions && document.allSubmissions.length > 0) {
      const sortedSubmissions = [...document.allSubmissions].sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
      return sortedSubmissions[0];
    }
    
    // Fallback to latestSubmission if it exists
    if (document.latestSubmission) {
      return document.latestSubmission;
    }
    
    // Return null if no submissions exist
    return null;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />;
      case 'REJECTED':
        return <XCircle className='h-4 w-4 text-rose-600 dark:text-rose-400' />;
      case 'PENDING':
        return <Clock className='h-4 w-4 text-amber-600 dark:text-amber-400' />;
      default:
        return <Clock className='text-muted-foreground h-4 w-4' />;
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
      default:
        return 'outline' as const;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString));
  };

  const renderDocumentList = () => {
    if (!data.requiredDocuments || data.requiredDocuments.length === 0) {
      return (
        <div className='py-8 text-center'>
          <p className='text-muted-foreground'>No documents found</p>
        </div>
      );
    }

    // Show ALL documents, not just those with submissions
    const sortedDocuments = data.requiredDocuments
      .sort((a, b) => a.displayOrder - b.displayOrder);

    if (sortedDocuments.length === 0) {
      return (
        <div className='py-8 text-center'>
          <p className='text-muted-foreground'>
            No documents configured for this verification request.
          </p>
        </div>
      );
    }

    return sortedDocuments.map((document) => {
      const latestSubmission = getActualLatestSubmission(document);
      
      // Skip documents without submissions for admin review
      if (!latestSubmission) {
        return null;
      }

      const actualLatestSubmission = {
        ...latestSubmission,
        documentName: document.name
      };

      return (
        <Card key={document.id} className='border-border/50 hover:border-border border transition-all hover:shadow-sm'>
          <CardContent className='p-4'>
            <div className='flex flex-col space-y-4 lg:flex-row lg:items-start lg:justify-between lg:space-y-0'>
              <div className='flex-1 space-y-3'>
                <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
                  <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                    <h4 className='text-lg font-semibold'>
                      {document.name}
                    </h4>
                    <div className='flex items-center gap-2'>
                      {document.isRequired && (
                        <Badge variant='outline' className='text-xs'>
                          Required
                        </Badge>
                      )}
                      {getStatusIcon(actualLatestSubmission.status)}
                      <Badge variant={getStatusVariant(actualLatestSubmission.status)}>
                        {actualLatestSubmission.status}
                      </Badge>
                      {document.submissionCount > 1 && (
                        <Badge variant='outline' className='text-xs'>
                          Resubmitted ({document.submissionCount}x)
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <p className='text-muted-foreground text-sm'>
                  {document.description}
                </p>

                <div className='grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3'>
                  <div className='space-y-1'>
                    <p className='text-muted-foreground font-medium'>
                      Current File
                    </p>
                    <p className='font-medium break-all'>
                      {actualLatestSubmission?.attachment?.attachmentName || 'No file'}
                    </p>
                  </div>
                  <div className='space-y-1'>
                    <p className='text-muted-foreground font-medium'>
                      File Size
                    </p>
                    <p className='font-medium'>
                      {actualLatestSubmission.attachment?.attachmentSize 
                        ? formatFileSize(actualLatestSubmission.attachment.attachmentSize)
                        : 'N/A'
                      }
                    </p>
                  </div>
                  <div className='space-y-1'>
                    <p className='text-muted-foreground font-medium'>
                      Submitted
                    </p>
                    <p className='font-medium'>
                      {actualLatestSubmission.submittedAt 
                        ? formatDate(actualLatestSubmission.submittedAt)
                        : 'Not submitted'
                      }
                    </p>
                  </div>
                </div>

                <div className='grid grid-cols-1 gap-4 text-sm sm:grid-cols-2'>
                  <div className='space-y-1'>
                    <p className='text-muted-foreground font-medium'>
                      Allowed Formats
                    </p>
                    <div className='flex flex-wrap gap-1'>
                      {document.allowedFormats.map((format) => (
                        <Badge key={format} variant='secondary' className='text-xs'>
                          {format.toUpperCase()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  {actualLatestSubmission.reviewedAt && (
                    <div className='space-y-1'>
                      <p className='text-muted-foreground font-medium'>
                        Last Reviewed
                      </p>
                      <p className='text-sm'>
                        {formatDate(actualLatestSubmission.reviewedAt)}
                        {actualLatestSubmission.reviewer && (
                          <span className='text-muted-foreground ml-1'>
                            by {actualLatestSubmission.reviewer.firstName}{' '}
                            {actualLatestSubmission.reviewer.lastName}
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                </div>

                {actualLatestSubmission.rejectionReason && (
                  <div className='border-destructive/50 rounded-lg border p-3'>
                    <p className='text-sm'>
                      <strong>Rejection Reason:</strong>{' '}
                      {actualLatestSubmission.rejectionReason}
                    </p>
                  </div>
                )}
              </div>

              <div className='flex flex-col gap-2 lg:ml-4'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => onViewDocument(actualLatestSubmission)}
                  className='w-full sm:w-auto'
                >
                  <Eye className='mr-2 h-4 w-4' />
                  View Document
                </Button>

                {actualLatestSubmission.status === 'PENDING' && (
                  <DocumentStatusPopover
                    document={actualLatestSubmission}
                    onStatusChange={(status, rejectionReason) =>
                      onDocumentStatusChange(actualLatestSubmission, status, rejectionReason)
                    }
                  />
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }).filter(Boolean); // Remove null values
  };

  return (
    <div className='space-y-6'>
      <div className='text-center space-y-2'>
        <FileText className='h-12 w-12 text-primary mx-auto' />
        <h3 className='text-lg font-semibold'>Review Documents</h3>
        <p className='text-muted-foreground text-sm'>
          Review and approve/reject each uploaded document
        </p>
      </div>

      <Card>
        <CardHeader className='pb-3'>
          <CardTitle className='flex items-center gap-2 text-lg'>
            <FileText className='h-5 w-5' />
            Document Review ({data.requiredDocuments?.length || 0} Required)
          </CardTitle>
        </CardHeader>
        <CardContent className='space-y-6'>
          {renderDocumentList()}
        </CardContent>
      </Card>
    </div>
  );
}

// Step 2: Currency Selection
function CurrencySelectionStep({ 
  availableCurrencies, 
  selectedCurrency, 
  onCurrencyChange,
  organizationName
}: {
  availableCurrencies: Array<{ currencyId: number; currency: string; defaultRate: number }>;
  selectedCurrency: string;
  onCurrencyChange: (currency: string) => void;
  organizationName: string;
}) {
  const fetchCurrencyOptions = async () => {
    return {
      data: availableCurrencies.map((currency) => ({
        id: currency.currencyId,
        name: currency.currency,
        isActive: true
      }))
    };
  };

  return (
    <div className='space-y-6'>
      <div className='text-center space-y-2'>
        <DollarSign className='h-12 w-12 text-primary mx-auto' />
        <h3 className='text-lg font-semibold'>Select Default Currency</h3>
        <p className='text-muted-foreground text-sm'>
          Choose the default currency for {organizationName}
        </p>
      </div>

      <Card>
        <CardContent className='p-6 space-y-4'>
          <div className='border-primary bg-primary/10 rounded-lg border p-3'>
            <div className='flex items-center gap-2'>
              <CheckCircle className='h-4 w-4 text-primary' />
              <p className='text-sm'>
                All documents have been approved. Please select a default currency.
              </p>
            </div>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='currency'>
              Default Currency <span className='text-red-500'>*</span>
            </Label>
            <MetadataCombobox
              value={selectedCurrency}
              onValueChange={onCurrencyChange}
              placeholder='Select a currency'
              searchPlaceholder='Search currencies...'
              fetchOptions={fetchCurrencyOptions}
            />
            {!selectedCurrency && (
              <p className='text-xs text-rose-500 dark:text-rose-400'>
                Please select a default currency
              </p>
            )}
          </div>

          <div className='bg-muted/50 rounded-lg border p-3'>
            <p className='text-sm font-medium'>Organization: {organizationName}</p>
            <p className='text-muted-foreground text-xs'>
              This will be the default currency for all financial operations.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Step 3: Final Approval
function FinalApprovalStep({ 
  organizationName, 
  requestId, 
  documentStats,
  selectedCurrency,
  rejectionReason,
  onRejectionReasonChange
}: {
  organizationName: string;
  requestId: number;
  documentStats: { total: number; approved: number; rejected: number; pending: number };
  selectedCurrency: string;
  rejectionReason: string;
  onRejectionReasonChange: (reason: string) => void;
}) {
  return (
    <div className='space-y-6'>
      <div className='text-center space-y-2'>
        <Shield className='h-12 w-12 text-primary mx-auto' />
        <h3 className='text-lg font-semibold'>Final Approval</h3>
        <p className='text-muted-foreground text-sm'>
          Review and confirm the verification approval
        </p>
      </div>

      <Card>
        <CardContent className='p-6 space-y-4'>
          <div className='border-primary bg-primary/10 rounded-lg border p-3'>
            <div className='flex items-center gap-2'>
              <CheckCircle className='h-4 w-4 text-primary' />
              <p className='text-sm'>
                Ready to approve verification request for {organizationName}
              </p>
            </div>
          </div>

          <div className='space-y-4'>
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1'>
                <p className='text-muted-foreground text-sm font-medium'>Organization</p>
                <p className='font-semibold'>{organizationName}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-muted-foreground text-sm font-medium'>Request ID</p>
                <p className='font-mono text-sm'>#{requestId}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-muted-foreground text-sm font-medium'>Documents Approved</p>
                <p className='font-semibold'>{documentStats.approved}/{documentStats.total}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-muted-foreground text-sm font-medium'>Default Currency</p>
                <p className='font-semibold'>{selectedCurrency}</p>
              </div>
            </div>

            <Separator />

            <div className='space-y-2'>
              <Label htmlFor='rejection-reason'>
                Additional Comments (Optional)
              </Label>
              <Textarea
                id='rejection-reason'
                value={rejectionReason}
                onChange={(e) => onRejectionReasonChange(e.target.value)}
                placeholder='Add any additional comments for this approval...'
                className='min-h-[80px]'
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function StepperVerificationDialog({
  open,
  onOpenChange,
  requestId
}: StepperVerificationDialogProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<VerificationRequestDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileViewerOpen, setFileViewerOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<DocumentSubmission | null>(null);
  const [processingAction, setProcessingAction] = useState(false);
  
  // Step management
  const [selectedCurrency, setSelectedCurrency] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchVerificationRequest = useCallback(async () => {
    if (!requestId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getVerificationRequestById(requestId);
      setData(response);
      // Clear any existing error when data loads successfully
      setError(null);
    } catch (err) {
      setError('Failed to load verification request');
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  const handleViewDocument = useCallback((document: DocumentSubmission) => {
    setSelectedDocument(document);
    setFileViewerOpen(true);
  }, []);

  const handleDocumentStatusChange = useCallback(async (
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
      // Refresh data without affecting dialog state
      await fetchVerificationRequest();
      
      // Don't close the dialog, just show success feedback
      // The dialog should remain open for continued document review
    } catch (err) {
      setError('Failed to update document status');
    } finally {
      setProcessingAction(false);
    }
  }, [data, fetchVerificationRequest]);

  const handleFinalApproval = useCallback(async () => {
    if (!data || !selectedCurrency) return;
    setProcessingAction(true);
    try {
      const currency = data.availableCurrencies.find(c => c.currency === selectedCurrency);
      if (!currency) throw new Error('Currency not found');

      const payload = {
        status: 'APPROVED' as const,
        rejectionReason: rejectionReason || null,
        currencyId: currency.currencyId
      };
      await updateVerificationStatus(data.verificationRequest.id, payload);
      await fetchVerificationRequest();
      onOpenChange(false);
    } catch (err) {
      setError('Failed to update verification status');
    } finally {
      setProcessingAction(false);
    }
  }, [data, selectedCurrency, rejectionReason, fetchVerificationRequest, onOpenChange]);

  // Create steps
  const steps = data ? [
    <DocumentReviewStep
      key="step1"
      data={data}
      onDocumentStatusChange={handleDocumentStatusChange}
      onViewDocument={handleViewDocument}
    />,
    <CurrencySelectionStep
      key="step2"
      availableCurrencies={data.availableCurrencies}
      selectedCurrency={selectedCurrency}
      onCurrencyChange={setSelectedCurrency}
      organizationName={data.verificationRequest.organization.name}
    />,
    <FinalApprovalStep
      key="step3"
      organizationName={data.verificationRequest.organization.name}
      requestId={data.verificationRequest.id}
      documentStats={data.documentStats}
      selectedCurrency={selectedCurrency}
      rejectionReason={rejectionReason}
      onRejectionReasonChange={setRejectionReason}
    />
  ] : [];

  const {
    currentStepIndex,
    step,
    isFirstStep,
    isLastStep,
    next,
    back
  } = useMultistepForm(steps);

  useEffect(() => {
    if (open && requestId) {
      fetchVerificationRequest();
    }
    // Reset states when dialog opens
    if (open) {
      setError(null);
      setSelectedCurrency('');
      setRejectionReason('');
    }
  }, [open, requestId, fetchVerificationRequest]);

  const canProceedToStep2 = data?.allRequiredDocumentsApproved;
  const canProceedToStep3 = canProceedToStep2 && selectedCurrency;

  const canGoNext = () => {
    if (currentStepIndex === 0) return canProceedToStep2;
    if (currentStepIndex === 1) return canProceedToStep3;
    return false;
  };

  const getStepTitle = () => {
    const titles = ['Document Review', 'Currency Selection', 'Final Approval'];
    return titles[currentStepIndex] || 'Unknown Step';
  };

  if (!data) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[60vw]'>
          <DialogHeader className='flex-shrink-0 space-y-4 pb-4'>
            <DialogTitle className='flex items-center gap-2 text-xl'>
              <Shield className='h-6 w-6' />
              <span className='truncate'>
                {data.verificationRequest.organization.name} - {getStepTitle()}
              </span>
            </DialogTitle>
            <DialogDescription className='text-base'>
              Step {currentStepIndex + 1} of 3: {getStepTitle()}
            </DialogDescription>
            
            {/* Progress Bar */}
            <div className='space-y-2'>
              <div className='flex justify-between text-sm text-muted-foreground'>
                <span>Progress</span>
                <span>{Math.round(((currentStepIndex + 1) / 3) * 100)}%</span>
              </div>
              <Progress value={((currentStepIndex + 1) / 3) * 100} className='h-2' />
            </div>
          </DialogHeader>

          {error && (
            <div className='border-destructive bg-destructive/10 rounded-lg border p-3 flex items-center gap-2'>
              <AlertCircle className='h-4 w-4 text-destructive' />
              <p className='text-sm text-destructive'>{error}</p>
            </div>
          )}

          <div className='flex-1 overflow-hidden'>
            <ScrollArea className='h-full pr-4'>
              <div className='pb-4'>
                {loading ? (
                  <div className='flex items-center justify-center py-8'>
                    <div className='flex items-center gap-2'>
                      <Loader2 className='h-4 w-4 animate-spin' />
                      <span className='text-sm'>Loading verification request...</span>
                    </div>
                  </div>
                ) : (
                  step
                )}
              </div>
            </ScrollArea>
          </div>

          {/* Navigation Footer */}
          <div className='flex-shrink-0 border-t pt-4'>
            <div className='flex justify-between'>
              <Button
                variant='outline'
                onClick={back}
                disabled={isFirstStep || processingAction}
              >
                <ChevronLeft className='mr-2 h-4 w-4' />
                Previous
              </Button>

              <div className='flex gap-2'>
                {!isLastStep ? (
                  <Button
                    onClick={next}
                    disabled={!canGoNext() || processingAction}
                  >
                    Next
                    <ChevronRight className='ml-2 h-4 w-4' />
                  </Button>
                ) : (
                  <Button
                    onClick={handleFinalApproval}
                    disabled={!canProceedToStep3 || processingAction}
                  >
                    {processingAction ? (
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    ) : (
                      <Check className='mr-2 h-4 w-4' />
                    )}
                    Approve Verification
                  </Button>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* File Viewer Dialog */}
      {selectedDocument && (
        <FileViewerDialog
          open={fileViewerOpen}
          onOpenChange={setFileViewerOpen}
          attachmentOrganizationId={data.verificationRequest.organization.id}
          attachmentPath={selectedDocument.attachment.attachmentPath}
          attachmentName={selectedDocument.attachment.attachmentName}
          contentType={selectedDocument.attachment.contentType}
        />
      )}
    </>
  );
}
