'use client';

import { useState } from 'react';
import {
  FileText,
  FileCheck,
  FileX,
  UploadCloud,
  Hourglass,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { uploadVerificationDocs } from '@/lib/actions/verify-organization';
import { useTranslation } from '@/components/providers/i18n-provider';
import type { VerificationStatus, RejectedDocument } from '../types';
import type { RequiredDocument } from '@/features/organization-verification/types';

interface VerificationProgressProps {
  status: VerificationStatus;
  onUploadDocument?: (documentName: string) => void;
  onResubmitDocument?: (documentId: string, documentName: string) => void;
  onRefreshStatus?: () => Promise<void>;
}

export const VerificationProgress = ({ 
  status, 
  onUploadDocument, 
  onResubmitDocument,
  onRefreshStatus 
}: VerificationProgressProps) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'not-submitted' | 'pending' | 'rejected' | 'approved'>('not-submitted');
  const [uploadStates, setUploadStates] = useState<Record<string, {
    isUploading: boolean;
    progress: number;
    error: string | null;
  }>>({});
  
  const stats = status.documentStats || {
    total: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    pending: 0,
    notSubmitted: 0
  };
  
  // Use the notSubmitted directly from documentStats
  const notSubmitted = stats.notSubmitted || 0;

  // Helper function to handle file upload
  const handleFileUpload = async (file: File, documentName: string, documentId?: number, isResubmit = false) => {
    const uploadKey = `${documentName}-${isResubmit ? 'resubmit' : 'upload'}`;
    
    setUploadStates(prev => ({
      ...prev,
      [uploadKey]: {
        isUploading: true,
        progress: 0,
        error: null
      }
    }));

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setUploadStates(prev => {
          const current = prev[uploadKey]?.progress || 0;
          if (current < 90) {
            return {
              ...prev,
              [uploadKey]: {
                ...prev[uploadKey],
                progress: current + 10
              }
            };
          }
          return prev;
        });
      }, 200);

      // Upload the file
      let result;
      if (documentId) {
        result = await uploadVerificationDocs(file, documentId);
      } else {
        // Fallback: convert file to base64 and use the general upload file API
        const base64Data = await readFileAsBase64(file);
        const { uploadFile } = await import('@/lib/file-upload');
        
        result = await uploadFile({
          fileData: base64Data,
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          documentType: documentName,
        });
      }

      clearInterval(progressInterval);

      if (result.error) {
        throw new Error(result.message || 'Upload failed');
      }

      // Set progress to 100% on success
      setUploadStates(prev => ({
        ...prev,
        [uploadKey]: {
          ...prev[uploadKey],
          isUploading: false,
          progress: 100,
          error: null
        }
      }));

      toast.success(
        isResubmit 
          ? `${documentName} ${t('verification.progress.messages.resubmitSuccess')}`
          : `${documentName} ${t('verification.progress.messages.uploadSuccess')}`
      );

      // Refresh verification status after successful upload
      if (onRefreshStatus) {
        try {
          await onRefreshStatus();
        } catch (error) {
          // Silently handle refresh errors - upload was successful
          toast.error(t('verification.progress.messages.refreshError'));
        }
      }

      // Call parent callbacks if needed
      if (isResubmit && onResubmitDocument) {
        onResubmitDocument(String(documentId), documentName);
      } else if (onUploadDocument) {
        onUploadDocument(documentName);
      }

    } catch (error: any) {
      setUploadStates(prev => ({
        ...prev,
        [uploadKey]: {
          ...prev[uploadKey],
          isUploading: false,
          progress: 0,
          error: error.message || 'Upload failed'
        }
      }));

      toast.error(error.message || t('verification.progress.messages.uploadFailed'));
    }
  };

  // Helper function to read file as base64
  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = (error) => {
        reject(error);
      };
    });
  };

  // Handle file selection
  const handleFileSelect = (documentName: string, documentId?: number, isResubmit = false) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        // Validate file type
        const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
        if (!validTypes.includes(file.type)) {
          toast.error(t('verification.progress.messages.invalidFileType'));
          return;
        }

        // Validate file size (10MB max)
        if (file.size > 10 * 1024 * 1024) {
          toast.error(t('verification.progress.messages.fileSizeLimit'));
          return;
        }

        await handleFileUpload(file, documentName, documentId, isResubmit);
      }
    };
    input.click();
  };
  
  // Get real document data by status
  const getDocumentsByStatus = (statusType: string) => {
    switch (statusType) {
      case 'not-submitted':
        // Filter required documents that haven't been submitted yet
        return status.requiredDocuments.filter(doc => 
          doc.status === 'NOT_SUBMITTED'
        );
      
      case 'pending':
        // Filter required documents that are pending or under review
        return status.requiredDocuments.filter(doc => 
          doc.status === 'PENDING' || doc.status === 'UNDER_REVIEW'
        );
      
      case 'rejected':
        // Use rejected documents from the status
        return status.rejectedDocuments;
      
      case 'approved':
        // Filter required documents that are approved
        return status.requiredDocuments.filter(doc => 
          doc.status === 'APPROVED'
        );
      
      default:
        return [];
    }
  };

  const TabButton = ({ 
    isActive, 
    onClick, 
    icon: Icon, 
    count, 
    label, 
    colorClasses 
  }: {
    isActive: boolean;
    onClick: () => void;
    icon: any;
    count: number;
    label: string;
    colorClasses: {
      bg: string;
      iconBg: string;
      textPrimary: string;
      textSecondary: string;
      decoration: string;
      ring?: string;
      border?: string;
      activeBg?: string;
    };
  }) => (
    <button
      onClick={onClick}
      className={`
        relative px-4 py-3 rounded-t-lg border-b-2 transition-all duration-200 
        flex items-center gap-3 min-w-0 flex-1
        ${isActive 
          ? `${colorClasses.activeBg || colorClasses.bg} ${colorClasses.border} border-b-2 shadow-sm` 
          : 'bg-muted/50 border-border hover:bg-muted/70'
        }
      `}
    >
      <div className={`
        flex h-8 w-8 items-center justify-center rounded-lg shadow-sm flex-shrink-0
        ${isActive ? colorClasses.iconBg : 'bg-muted-foreground'}
      `}>
        <Icon className='h-4 w-4 text-white' />
      </div>
      <div className='flex-1 min-w-0'>
        <div className='flex items-center gap-2'>
          <span className={`
            text-sm font-medium truncate
            ${isActive ? colorClasses.textPrimary : 'text-muted-foreground'}
          `}>
            {label}
          </span>
          <span className={`
            inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full text-xs font-medium
            ${isActive 
              ? `${colorClasses.textPrimary} bg-background/20` 
              : 'bg-muted text-muted-foreground'
            }
          `}>
            {count}
          </span>
        </div>
      </div>
    </button>
  );

  return (
    <Card className='w-full'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <div className='flex h-8 w-8 items-center justify-center rounded-lg bg-primary shadow-sm'>
            <FileText className='h-4 w-4 text-primary-foreground' />
          </div>
          {t('verification.progress.title')}
        </CardTitle>
        <CardDescription>
          {t('verification.progress.description')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="w-full">
          <div className="flex border-b  rounded-t-lg p-1">
            {/* Not Submitted Tab */}
            <TabButton
              isActive={activeTab === 'not-submitted'}
              onClick={() => setActiveTab('not-submitted')}
              icon={UploadCloud}
              count={notSubmitted}
              label={t('verification.progress.tabs.notSubmitted')}
              colorClasses={{
                bg: 'bg-muted/50',
                iconBg: 'bg-muted-foreground',
                textPrimary: 'text-foreground',
                textSecondary: 'text-muted-foreground',
                decoration: 'bg-muted/30',
                ring: 'ring-muted-foreground',
                border: 'border-muted-foreground',
                activeBg: 'bg-background'
              }}
            />

            {/* Pending Tab */}
            <TabButton
              isActive={activeTab === 'pending'}
              onClick={() => setActiveTab('pending')}
              icon={Hourglass}
              count={stats.pending}
              label={t('verification.progress.tabs.pending')}
              colorClasses={{
                bg: 'bg-yellow-50 dark:bg-yellow-950/30',
                iconBg: 'bg-yellow-600 dark:bg-yellow-500',
                textPrimary: 'text-yellow-900 dark:text-yellow-100',
                textSecondary: 'text-yellow-700 dark:text-yellow-200',
                decoration: 'bg-yellow-100/50 dark:bg-yellow-900/30',
                ring: 'ring-yellow-500',
                border: 'border-yellow-500',
                activeBg: 'bg-background'
              }}
            />

            {/* Rejected Tab */}
            <TabButton
              isActive={activeTab === 'rejected'}
              onClick={() => setActiveTab('rejected')}
              icon={FileX}
              count={stats.rejected}
              label={t('verification.progress.tabs.rejected')}
              colorClasses={{
                bg: 'bg-destructive/10',
                iconBg: 'bg-destructive',
                textPrimary: 'text-destructive',
                textSecondary: 'text-destructive/80',
                decoration: 'bg-destructive/20',
                ring: 'ring-destructive',
                border: 'border-destructive',
                activeBg: 'bg-background'
              }}
            />

            {/* Approved Tab */}
            <TabButton
              isActive={activeTab === 'approved'}
              onClick={() => setActiveTab('approved')}
              icon={FileCheck}
              count={stats.approved}
              label={t('verification.progress.tabs.approved')}
              colorClasses={{
                bg: 'bg-green-50 dark:bg-green-950/30',
                iconBg: 'bg-green-600 dark:bg-green-500',
                textPrimary: 'text-green-900 dark:text-green-100',
                textSecondary: 'text-green-700 dark:text-green-200',
                decoration: 'bg-green-100/50 dark:bg-green-900/30',
                ring: 'ring-green-500',
                border: 'border-green-500',
                activeBg: 'bg-background'
              }}
            />
          </div>
          
          {/* Tab Content Container */}
          <div className=" border  border-t-0 rounded-b-lg p-6">
          {activeTab === 'not-submitted' && (
            <div>
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <UploadCloud className="h-5 w-5 text-muted-foreground" />
                  <h3 className="text-lg font-semibold">{t('verification.progress.sections.notSubmitted')}</h3>
                </div>
                {getDocumentsByStatus('not-submitted').length > 0 ? (
                  <div className="grid gap-3">
                    {getDocumentsByStatus('not-submitted').map((doc) => {
                      const requiredDoc = doc as RequiredDocument;
                      return (
                        <div
                          key={requiredDoc.id}
                          className="flex items-center justify-between p-4 rounded-lg border bg-muted/30"
                        >
                          <div className="flex items-center gap-3">
                            <UploadCloud className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="font-medium text-foreground">{requiredDoc.name}</p>
                              <p className="text-sm text-muted-foreground">{t('verification.progress.messages.awaitingSubmission')}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{t('verification.progress.documentStatus.notSubmitted')}</Badge>
                            {uploadStates[`${requiredDoc.name}-upload`]?.isUploading ? (
                              <div className="flex items-center gap-2">
                                <div className="w-20">
                                  <Progress value={uploadStates[`${requiredDoc.name}-upload`]?.progress || 0} className="h-2" />
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {uploadStates[`${requiredDoc.name}-upload`]?.progress || 0}%
                                </span>
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => handleFileSelect(requiredDoc.name, requiredDoc.id)}
                                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                              >
                                <Upload className="h-4 w-4 mr-1" />
                                {t('verification.progress.actions.upload')}
                              </Button>
                            )}
                            {uploadStates[`${requiredDoc.name}-upload`]?.error && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <AlertCircle className="h-4 w-4 text-destructive cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent side="top" className="bg-destructive text-destructive-foreground">
                                  <p>{uploadStates[`${requiredDoc.name}-upload`].error}</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <UploadCloud className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>{t('verification.progress.messages.noPendingSubmission')}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {activeTab === 'pending' && (
            <div>
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Hourglass className="h-5 w-5 text-yellow-600 dark:text-yellow-500" />
                  <h3 className="text-lg font-semibold">{t('verification.progress.sections.pendingReview')}</h3>
                </div>
                {getDocumentsByStatus('pending').length > 0 ? (
                  <div className="grid gap-3">
                    {getDocumentsByStatus('pending').map((doc) => {
                      const requiredDoc = doc as RequiredDocument;
                      return (
                        <div
                          key={requiredDoc.id}
                          className="flex items-center justify-between p-4 rounded-lg border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950/30"
                        >
                          <div className="flex items-center gap-3">
                            <Hourglass className="h-4 w-4 text-yellow-600 dark:text-yellow-500" />
                            <div>
                              <p className="font-medium text-yellow-900 dark:text-yellow-100">{requiredDoc.name}</p>
                              <p className="text-sm text-yellow-700 dark:text-yellow-200">{t('verification.progress.messages.underReview')}</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="border-yellow-300 dark:border-yellow-700 text-yellow-700 dark:text-yellow-200">
                            {t('verification.progress.documentStatus.pending')}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-yellow-600 dark:text-yellow-400">
                    <Hourglass className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>{t('verification.progress.messages.noPendingReview')}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {activeTab === 'rejected' && (
            <div>
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <FileX className="h-5 w-5 text-destructive" />
                  <h3 className="text-lg font-semibold">{t('verification.progress.sections.rejectedDocuments')}</h3>
                </div>
                {getDocumentsByStatus('rejected').length > 0 ? (
                  <div className="grid gap-3">
                    {getDocumentsByStatus('rejected').map((doc) => {
                      const rejectedDoc = doc as RejectedDocument;
                      
                      // Find the corresponding required document to get the correct ID for resubmission
                      const correspondingRequiredDoc = status.requiredDocuments.find(
                        reqDoc => reqDoc.name === rejectedDoc.documentName
                      );
                      
                      return (
                        <div
                          key={rejectedDoc.id}
                          className="flex items-center justify-between p-4 rounded-lg border border-destructive/20 bg-destructive/10"
                        >
                          <div className="flex items-center gap-3">
                            <FileX className="h-4 w-4 text-destructive" />
                            <div>
                              <p className="font-medium text-destructive">{rejectedDoc.documentName}</p>
                              <p className="text-sm text-destructive/80">{t('verification.progress.messages.requiresResubmission')}</p>
                              {rejectedDoc.rejectionReason && (
                                <p className="text-xs text-destructive/70 mt-1">
                                  {t('verification.progress.messages.rejectionReason')}: {rejectedDoc.rejectionReason}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="border-destructive/30 text-destructive">
                              {t('verification.progress.documentStatus.rejected')}
                            </Badge>
                            {uploadStates[`${rejectedDoc.documentName}-resubmit`]?.isUploading ? (
                              <div className="flex items-center gap-2">
                                <div className="w-20">
                                  <Progress value={uploadStates[`${rejectedDoc.documentName}-resubmit`]?.progress || 0} className="h-2" />
                                </div>
                                <span className="text-xs text-destructive">
                                  {uploadStates[`${rejectedDoc.documentName}-resubmit`]?.progress || 0}%
                                </span>
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => handleFileSelect(
                                  rejectedDoc.documentName, 
                                  correspondingRequiredDoc?.id || rejectedDoc.id, 
                                  true
                                )}
                                className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                              >
                                <RefreshCw className="h-4 w-4 mr-1" />
                                {t('verification.progress.actions.resubmit')}
                              </Button>
                            )}
                            {uploadStates[`${rejectedDoc.documentName}-resubmit`]?.error && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <AlertCircle className="h-4 w-4 text-destructive cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent side="top" className="bg-destructive text-destructive-foreground">
                                  <p>{uploadStates[`${rejectedDoc.documentName}-resubmit`].error}</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-destructive">
                    <FileX className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>{t('verification.progress.messages.noRejectedDocuments')}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
                    {activeTab === 'approved' && (
            <div>
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-500" />
                  <h3 className="text-lg font-semibold">{t('verification.progress.sections.approvedDocuments')}</h3>
                </div>
                {getDocumentsByStatus('approved').length > 0 ? (
                  <div className="grid gap-3">
                    {getDocumentsByStatus('approved').map((doc) => {
                      const requiredDoc = doc as RequiredDocument;
                      return (
                        <div
                          key={requiredDoc.id}
                          className="flex items-center justify-between p-4 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/30"
                        >
                          <div className="flex items-center gap-3">
                            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-500" />
                            <div>
                              <p className="font-medium text-green-900 dark:text-green-100">{requiredDoc.name}</p>
                              <p className="text-sm text-green-700 dark:text-green-200">{t('verification.progress.messages.verificationComplete')}</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="border-green-300 dark:border-green-700 text-green-700 dark:text-green-200">
                            {t('verification.progress.documentStatus.approved')}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-green-600 dark:text-green-400">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>{t('verification.progress.messages.noApprovedDocuments')}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
