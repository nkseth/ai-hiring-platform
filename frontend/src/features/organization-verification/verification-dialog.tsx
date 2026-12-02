'use client';

import type React from 'react';

import { type FC, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import type {
  RequiredDocument,
  DocumentUploadState,
  DocumentReview
} from './types';
import { Button } from '@/components/ui/button';
import { FileUploader } from '@/components/file-uploader';
import { toast } from 'sonner';
import {
  Loader2,
  CheckCircle,
  FileText,
  ArrowLeft,
  ArrowRight,
  Clock,
  XCircle,
  AlertCircle
} from 'lucide-react';
import useMultistepForm from '@/hooks/use-multistep-form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { uploadVerificationDocs } from '@/lib/actions/verify-organization';

type DocumentStepProps = {
  doc: RequiredDocument;
  onUpload: (file: File) => void;
  isUploading: boolean;
  uploadKey: string;
  documentStates: Record<number, DocumentUploadState>;
};

const DocumentStep: FC<DocumentStepProps> = ({
  doc,
  onUpload,
  isUploading,
  uploadKey,
  documentStates
}) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle className='h-4 w-4 text-green-500' />;
      case 'REJECTED':
        return <XCircle className='text-destructive h-4 w-4' />;
      case 'PENDING':
      case 'UNDER_REVIEW':
        return (
          <Clock className='h-4 w-4 text-yellow-500 dark:text-yellow-400' />
        );
      default:
        return <AlertCircle className='h-4 w-4 text-slate-400' />;
    }
  };

  return (
    <div className='space-y-8'>
      {/* Document Header */}
      <div className='flex items-center gap-2'>
        <h4 className='text-foreground text-lg font-semibold'>
          Required Submission
        </h4>
      </div>
      <div className='border-border relative overflow-hidden rounded-2xl border p-8 shadow-sm'>
        <div className='relative flex items-start justify-between'>
          <div className='flex items-start gap-4'>
            <div className='from-primary to-primary/80 shadow-primary/25 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg'>
              <FileText className='h-5 w-5 text-white' />
            </div>
            <div className='space-y-2'>
              <h3 className='text-foreground text-lg font-semibold'>
                {doc.name}
              </h3>
              <p className='text-muted-foreground max-w-md text-sm leading-relaxed'>
                {doc.description}
              </p>
            </div>
          </div>
          <div className='flex items-center gap-2'>
            {getStatusIcon(
              uploadKey && documentStates[doc.id]?.uploaded
                ? 'UPLOADED'
                : doc.status
            )}
            <Badge
              variant={
                doc.status === 'APPROVED'
                  ? 'default'
                  : doc.status === 'REJECTED'
                    ? 'destructive'
                    : doc.status === 'PENDING' || doc.status === 'UNDER_REVIEW'
                      ? 'secondary'
                      : uploadKey && documentStates[doc.id]?.uploaded
                        ? 'secondary'
                        : 'outline'
              }
              className='px-3 py-1 text-sm font-medium'
            >
              {uploadKey && documentStates[doc.id]?.uploaded
                ? 'Uploaded'
                : doc.status === 'NOT_SUBMITTED'
                  ? 'Not Submitted'
                  : doc.status.replace('_', ' ')}
            </Badge>
          </div>
        </div>
      </div>

      {/* Current Submission */}
      {doc.latestReview && (
        <div className='space-y-4'>
          <div className='flex items-center gap-2'>
            <h4 className='text-foreground text-lg font-semibold'>
              Current Submission
            </h4>
          </div>
          <div className='border-border bg-background rounded-xl border p-6 shadow-sm'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-4'>
                <div className='bg-muted flex h-12 w-12 items-center justify-center rounded-lg'>
                  <FileText className='text-muted-foreground h-6 w-6' />
                </div>
                <div className='space-y-1'>
                  <p className='text-foreground font-medium'>
                    {doc.latestReview.attachment.attachmentName}
                  </p>
                  <p className='text-muted-foreground text-sm'>
                    {Math.round(
                      doc.latestReview.attachment.attachmentSize / 1024
                    )}{' '}
                    KB
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  doc.latestReview.status === 'APPROVED'
                    ? 'default'
                    : 'destructive'
                }
                className='text-sm'
              >
                {doc.latestReview.status}
              </Badge>
            </div>
          </div>
        </div>
      )}

      {/* Submission History */}
      {doc.allReviews && doc.allReviews.length > 0 && (
        <div className='space-y-4'>
          <div className='flex items-center gap-2'>
            <div className='h-1 w-8 rounded-full bg-gradient-to-r from-slate-400 to-slate-500' />
            <h4 className='text-lg font-semibold text-slate-700'>
              Submission History
            </h4>
          </div>
          <div className='max-h-48 space-y-3 overflow-y-auto pr-2'>
            {doc.allReviews.map((entry: DocumentReview) => (
              <div
                key={entry.id}
                className={cn(
                  'rounded-xl border p-4 transition-all duration-200 hover:shadow-sm',
                  entry.status === 'REJECTED'
                    ? 'border-red-200 bg-red-50/50'
                    : 'border-border bg-muted/50'
                )}
              >
                <div className='flex items-start justify-between gap-4'>
                  <div className='min-w-0 flex-1 space-y-2'>
                    <div className='flex items-center gap-3'>
                      <div className='flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm'>
                        <FileText className='text-muted-foreground h-4 w-4' />
                      </div>
                      <span className='text-foreground truncate font-medium'>
                        {entry.attachment.attachmentName}
                      </span>
                    </div>
                    {entry.status === 'REJECTED' && entry.rejectionReason && (
                      <div className='ml-11 rounded-lg bg-red-100 p-3'>
                        <p className='text-sm text-red-700'>
                          <span className='font-medium'>Rejection reason:</span>{' '}
                          {entry.rejectionReason}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className='shrink-0 space-y-2 text-right'>
                    <Badge
                      variant={
                        entry.status === 'APPROVED' ? 'default' : 'destructive'
                      }
                      className='text-xs'
                    >
                      {entry.status}
                    </Badge>
                    <div className='text-muted-foreground text-xs'>
                      {formatDate(entry.submittedAt)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Section */}
      {doc.canUpload !== false && (
        <div className='space-y-6'>
          <div className='flex items-center gap-2'>
            <h4 className='text-foreground text-lg font-semibold'>
              Upload New Document
            </h4>
          </div>

          <div
            className={cn(
              'group relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300',
              isUploading
                ? 'border-primary bg-primary/5'
                : documentStates[doc.id]?.uploaded
                  ? 'border-green-500 bg-green-50 dark:bg-green-950/20'
                  : 'border-border bg-muted/50 hover:border-primary hover:bg-primary/5'
            )}
          >
            <div className='relative p-6'>
              {isUploading ? (
                <div className='flex flex-col items-center justify-center gap-3 py-6'>
                  <div className='bg-primary/10 flex h-12 w-12 items-center justify-center rounded-full'>
                    <Loader2 className='text-primary h-6 w-6 animate-spin' />
                  </div>
                  <div className='space-y-2 text-center'>
                    <p className='text-foreground font-semibold'>
                      Uploading document...
                    </p>
                    <p className='text-muted-foreground text-sm'>
                      Please wait while we process your file
                    </p>
                  </div>
                  {documentStates[doc.id]?.uploadProgress !== undefined && (
                    <div className='w-full max-w-xs'>
                      <Progress
                        value={documentStates[doc.id].uploadProgress}
                        className='h-2'
                      />
                      <p className='mt-2 text-center text-xs text-blue-600'>
                        {documentStates[doc.id].uploadProgress}% complete
                      </p>
                    </div>
                  )}
                </div>
              ) : documentStates[doc.id]?.uploaded ? (
                <div className='flex flex-col items-center justify-center gap-3 py-6'>
                  <div className='flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20'>
                    <CheckCircle className='h-6 w-6 text-green-600 dark:text-green-400' />
                  </div>
                  <div className='space-y-2 text-center'>
                    <p className='text-foreground font-semibold'>
                      Document uploaded successfully!
                    </p>
                    <p className='text-muted-foreground text-sm'>
                      Your document is now pending review
                    </p>
                  </div>
                </div>
              ) : (
                <div className='space-y-6'>
                  <FileUploader
                    key={uploadKey}
                    maxFiles={1}
                    onUpload={async (files) => {
                      if (files[0]) {
                        onUpload(files[0]);
                      }
                    }}
                    disabled={isUploading}
                    accept={{
                      'application/pdf': doc.allowedFormats.includes('pdf')
                        ? ['.pdf']
                        : [],
                      'image/*': doc.allowedFormats.filter((f) =>
                        f.startsWith('image/')
                      )
                    }}
                    className='w-full border-none bg-transparent'
                  />
                </div>
              )}
            </div>
          </div>

          <div className='space-y-3'>
            <div className='text-muted-foreground flex items-center gap-2 text-sm'>
              <FileText className='h-4 w-4' />
              <span>
                <span className='font-medium'>Accepted formats:</span>{' '}
                {doc.allowedFormats.join(', ').toUpperCase()}
              </span>
            </div>

            {doc.uploadInstructions && (
              <Alert className='border-blue-200 bg-blue-50/50'>
                <AlertCircle className='h-4 w-4 text-blue-600' />
                <AlertDescription className='text-blue-800'>
                  {doc.uploadInstructions}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

type VerificationDialogProps = {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  requiredDocs: RequiredDocument[];
  onDocumentUpload?: () => void;
};

export const VerificationDialog: FC<VerificationDialogProps> = ({
  trigger,
  open,
  onOpenChange,
  requiredDocs,
  onDocumentUpload
}) => {
  const [documentStates, setDocumentStates] = useState<
    Record<number, DocumentUploadState>
  >({});
  const [uploadKeys] = useState(
    () =>
      requiredDocs?.reduce<Record<number, string>>((acc, doc) => {
        acc[doc.id] = `upload-${doc.id}-${Date.now()}`;
        return acc;
      }, {}) || {}
  );

  // Initialize form steps
  const steps =
    requiredDocs?.map((doc) => (
      <DocumentStep
        key={doc.id}
        doc={doc}
        onUpload={(file) => handleFileUpload(doc.id, file)}
        isUploading={documentStates[doc.id]?.uploading || false}
        uploadKey={uploadKeys[doc.id]}
        documentStates={documentStates}
      />
    )) || [];

  const {
    currentStepIndex,
    step,
    steps: formSteps,
    isFirstStep,
    isLastStep,
    back,
    next
  } = useMultistepForm(steps);

  const handleFileUpload = async (docId: number, file: File) => {
    setDocumentStates((prev) => ({
      ...prev,
      [docId]: {
        file,
        uploading: true,
        uploaded: false,
        error: null,
        attachmentName: null,
        uploadProgress: 0
      }
    }));

    try {
      const progressInterval = setInterval(() => {
        setDocumentStates((prev) => {
          const current = prev[docId]?.uploadProgress || 0;
          if (current < 90) {
            return {
              ...prev,
              [docId]: {
                ...prev[docId],
                uploadProgress: current + 10
              }
            };
          }
          return prev;
        });
      }, 200);

      // Call the actual API
      const result = await uploadVerificationDocs(file, docId);

      // Clear progress interval
      clearInterval(progressInterval);

      // Check for error response
      if (result?.error) {
        setDocumentStates((prev) => ({
          ...prev,
          [docId]: {
            ...prev[docId],
            uploading: false,
            uploaded: false,
            error: result.message || 'Upload failed',
            uploadProgress: 0
          }
        }));

        toast.error('Document upload failed', {
          description: result.message || 'Please try again.'
        });
        return;
      }

      // Update state with success
      setDocumentStates((prev) => ({
        ...prev,
        [docId]: {
          ...prev[docId],
          uploading: false,
          uploaded: true,
          attachmentName: file.name,
          uploadProgress: 100,
          error: null
        }
      }));

      toast.success('Document uploaded successfully', {
        description: 'Your document has been uploaded and is pending review.'
      });

      // Trigger callback to refresh parent component
      if (onDocumentUpload) {
        onDocumentUpload();
      }

      // Move to next step if not the last
      if (!isLastStep) {
        next();
      }
    } catch (error) {
      setDocumentStates((prev) => ({
        ...prev,
        [docId]: {
          ...prev[docId],
          uploading: false,
          error: 'Failed to upload document. Please try again.',
          uploadProgress: 0
        }
      }));

      toast.error('Upload failed', {
        description:
          'There was an error uploading your document. Please try again.'
      });
    }
  };

  const currentDocument = requiredDocs?.[currentStepIndex];

  // Calculate progress based on actual completion status
  const calculateProgress = () => {
    if (!requiredDocs || requiredDocs.length === 0) return 0;
    const completedDocs = requiredDocs.filter((doc) => {
      return (
        doc.status === 'APPROVED' ||
        doc.status === 'PENDING' ||
        doc.status === 'UNDER_REVIEW' ||
        doc.status === 'RESUBMITTED' ||
        documentStates[doc.id]?.uploaded ||
        doc.latestReview
      );
    });
    return (completedDocs.length / requiredDocs.length) * 100;
  };

  const progress = calculateProgress();

  // Check if current document can proceed to next step
  const canProceedToNext = () => {
    if (!currentDocument) return false;
    if (
      currentDocument.status === 'APPROVED' ||
      currentDocument.status === 'PENDING' ||
      currentDocument.status === 'UNDER_REVIEW' ||
      currentDocument.status === 'RESUBMITTED'
    ) {
      return true;
    }
    if (documentStates[currentDocument.id]?.uploaded) {
      return true;
    }
    if (currentDocument.latestReview) {
      return true;
    }
    return false;
  };

  if (!requiredDocs || requiredDocs.length === 0) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
        <DialogContent className='sm:max-w-md'>
          <DialogHeader className='space-y-4 text-center'>
            <div className='mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20'>
              <CheckCircle className='h-8 w-8 text-green-600 dark:text-green-400' />
            </div>
            <DialogTitle className='text-xl'>No Documents Required</DialogTitle>
            <DialogDescription className='text-base'>
              Your organization doesn&apos;t require any document verification
              at this time.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className='flex max-h-[90vh] flex-col overflow-hidden sm:max-w-5xl'>
        <DialogHeader className='border-border space-y-6 border-b pb-6'>
          <div className='flex items-center gap-4'>
            <div className='from-primary to-primary/80 shadow-primary/25 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg'>
              <FileText className='h-7 w-7 text-white' />
            </div>
            <div className='space-y-1'>
              <DialogTitle className='text-foreground text-2xl font-bold'>
                Organization Verification
              </DialogTitle>
              <DialogDescription className='text-muted-foreground text-base'>
                Upload the required documents to verify your organization. All
                documents will be reviewed within 2-3 business days.
              </DialogDescription>
            </div>
          </div>

          {/* Enhanced Progress Section */}
          <div className='space-y-4'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-3'>
                <div className='bg-primary/10 text-primary flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold'>
                  {currentStepIndex + 1}
                </div>
                <span className='text-foreground font-medium'>
                  {currentDocument?.name}
                </span>
              </div>
              <div className='text-right'>
                <div className='text-foreground text-sm font-medium'>
                  {Math.round(progress)}% Complete
                </div>
                <div className='text-muted-foreground text-xs'>
                  Step {currentStepIndex + 1} of {formSteps.length}
                </div>
              </div>
            </div>

            <div className='space-y-2'>
              <Progress value={progress} className='h-3' />
              <div className='text-muted-foreground flex justify-between text-xs'>
                <span>
                  {requiredDocs?.filter(
                    (doc) =>
                      doc.status === 'APPROVED' ||
                      doc.status === 'PENDING' ||
                      doc.status === 'UNDER_REVIEW' ||
                      doc.status === 'RESUBMITTED' ||
                      documentStates[doc.id]?.uploaded ||
                      doc.latestReview
                  ).length || 0}{' '}
                  of {requiredDocs?.length || 0} documents submitted
                </span>
                <span>
                  {requiredDocs?.filter((doc) => doc.status === 'APPROVED')
                    .length || 0}{' '}
                  approved
                </span>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Document Step Content */}
        <div className='min-h-0 flex-1 overflow-y-auto px-1 py-4'>{step}</div>

        <DialogFooter className='border-border border-t pt-6'>
          <div className='flex w-full items-center justify-between'>
            <Button
              variant='outline'
              onClick={back}
              disabled={isFirstStep}
              className='flex items-center gap-2 bg-transparent px-6'
            >
              <ArrowLeft className='h-4 w-4' />
              Previous
            </Button>

            <div className='flex items-center gap-3'>
              <Button
                onClick={() => {
                  if (isLastStep && progress === 100) {
                    onOpenChange?.(false);
                    // Trigger callback to refresh parent component
                    if (onDocumentUpload) {
                      onDocumentUpload();
                    }
                    toast.success('All documents uploaded!', {
                      description:
                        'Your documents have been submitted for review.'
                    });
                  } else {
                    next();
                  }
                }}
                disabled={
                  documentStates[currentDocument?.id]?.uploading ||
                  (!isLastStep && !canProceedToNext())
                }
                className='flex items-center gap-2 px-6'
              >
                {documentStates[currentDocument?.id]?.uploading ? (
                  <>
                    <Loader2 className='h-4 w-4 animate-spin' />
                    Uploading...
                  </>
                ) : isLastStep && progress === 100 ? (
                  <>
                    <CheckCircle className='h-4 w-4' />
                    Complete Verification
                  </>
                ) : (
                  <>
                    Next Document
                    <ArrowRight className='h-4 w-4' />
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
