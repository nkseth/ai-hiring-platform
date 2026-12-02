'use client';

import { useState, useCallback } from 'react';
import { 
  Upload, 
  FileText, 
  AlertCircle, 
  Loader2 
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileUploader } from '@/components/file-uploader';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { uploadVerificationDocs } from '@/lib/actions/verify-organization';

interface DocumentUploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentName: string;
  documentId?: number;
  isResubmit?: boolean;
  onUploadSuccess?: () => void;
}

export function DocumentUploadModal({
  open,
  onOpenChange,
  documentName,
  documentId,
  isResubmit = false,
  onUploadSuccess
}: DocumentUploadModalProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});

  const allowedFileTypes = {
    'application/pdf': ['.pdf'],
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/jpg': ['.jpg']
  };

  const maxFileSize = 10 * 1024 * 1024; // 10MB

  const handleUpload = useCallback(async (filesToUpload: File[]) => {
    if (!filesToUpload.length) return;

    setUploading(true);
    const file = filesToUpload[0]; // Only handle single file for now

    try {
      // Set progress to 0 initially
      setUploadProgress({ [file.name]: 0 });

      // Simulate progress updates (since we don't have real progress from the API)
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          const current = prev[file.name] || 0;
          if (current < 90) {
            return { ...prev, [file.name]: current + 10 };
          }
          return prev;
        });
      }, 200);

      let result;
      
      if (documentId) {
        // Upload with specific document ID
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
      setUploadProgress({ [file.name]: 100 });

      toast.success(
        isResubmit 
          ? `${documentName} resubmitted successfully`
          : `${documentName} uploaded successfully`
      );

      // Call success callback if provided
      onUploadSuccess?.();

      // Close modal after a short delay
      setTimeout(() => {
        onOpenChange(false);
        setFiles([]);
        setUploadProgress({});
      }, 1000);

    } catch (error: any) {
      toast.error(error.message || 'Failed to upload document');
      setUploadProgress({});
    } finally {
      setUploading(false);
    }
  }, [documentName, documentId, isResubmit, onUploadSuccess, onOpenChange]);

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

  const handleClose = () => {
    if (uploading) {
      toast.warning('Upload in progress. Please wait...');
      return;
    }
    onOpenChange(false);
    setFiles([]);
    setUploadProgress({});
  };

  const handleFileChange = (newFiles: React.SetStateAction<File[]>) => {
    setFiles(newFiles);
    setUploadProgress({});
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isResubmit ? (
              <>
                <FileText className="h-5 w-5 text-red-600" />
                Resubmit Document
              </>
            ) : (
              <>
                <Upload className="h-5 w-5 text-blue-600" />
                Upload Document
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {isResubmit ? (
              <>
                Resubmit your <strong>{documentName}</strong> document. Please ensure the new document addresses any previous feedback.
              </>
            ) : (
              <>
                Upload your <strong>{documentName}</strong> document. Make sure the document is clear and contains all required information.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Document Information */}
          <div className="rounded-lg border border-gray-200 p-4 bg-gray-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-100 p-2">
                  <FileText className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">{documentName}</h3>
                  <p className="text-sm text-gray-500">
                    {isResubmit ? 'Document resubmission required' : 'Required for verification'}
                  </p>
                </div>
              </div>
              <Badge variant={isResubmit ? "destructive" : "secondary"}>
                {isResubmit ? "Rejected" : "Required"}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* File Upload Section */}
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">
                Upload Document
              </h4>
              <FileUploader
                value={files}
                onValueChange={handleFileChange}
                onUpload={handleUpload}
                progresses={uploadProgress}
                accept={allowedFileTypes}
                maxSize={maxFileSize}
                maxFiles={1}
                disabled={uploading}
                className="w-full"
              />
            </div>

            {/* Upload Guidelines */}
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5" />
                <div className="space-y-1">
                  <h5 className="text-sm font-medium text-amber-800">
                    Upload Guidelines
                  </h5>
                  <ul className="text-xs text-amber-700 space-y-1">
                    <li>• Supported formats: PDF, JPG, JPEG, PNG</li>
                    <li>• Maximum file size: 10MB</li>
                    <li>• Ensure document is clear and readable</li>
                    <li>• Document must be valid and not expired</li>
                    {isResubmit && <li>• Address any previous feedback or rejections</li>}
                  </ul>
                </div>
              </div>
            </div>

            {/* Upload Status */}
            {uploading && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                <div className="flex items-center gap-3">
                  <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-blue-800">
                      {isResubmit ? 'Resubmitting document...' : 'Uploading document...'}
                    </p>
                    <p className="text-xs text-blue-600">
                      Please don&apos;t close this window
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex justify-between">
          <Button 
            variant="outline" 
            onClick={handleClose}
            disabled={uploading}
          >
            Cancel
          </Button>
          <Button 
            onClick={() => files.length > 0 && handleUpload(files)}
            disabled={files.length === 0 || uploading}
            className={isResubmit ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}
          >
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isResubmit ? 'Resubmitting...' : 'Uploading...'}
              </>
            ) : (
              <>
                {isResubmit ? (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    Resubmit Document
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Document
                  </>
                )}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
