'use client';

import type React from 'react';
import { useTranslation } from '@/components/providers/i18n-provider';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import {
  confirmCandidateResumeUpload,
  presignCandidateResumeUpload
} from '@/lib/actions/candidate';
import { formatServerActionError } from '@/lib/error-handling';
import { uploadResumeWithPresignedUrl } from '@/lib/resume-upload';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import {
  Upload,
  Loader2,
  FileText,
  X,
  Check,
  AlertCircle,
  RefreshCcw
} from 'lucide-react';
import { toast } from 'sonner';
import * as z from 'zod';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle
} from '@/components/ui/drawer';

import {
  type FileStatus,
  getFileStatusesForJob,
  updateFileStatuses,
  updateSingleFileStatus,
  getUploadCounts,
  clearFileStatuses
} from '../store/upload-store';

type ResumeFormData = z.infer<ReturnType<typeof createResumeSchema>>;

// Helper function to create schema (will be called inside component)
function createResumeSchema(t: (key: string) => string) {
  return z.object({
    resume: z
      .any()
      .refine(
        (files) => files && files.length > 0,
        t('candidates.addCandidate.validation.selectFiles')
      )
      .refine((files) => {
        if (!files) return false;
        return Array.from(files).every((file: any) => file.size <= 10000000);
      }, t('candidates.addCandidate.validation.fileSize'))
      .refine((files) => {
        if (!files) return false;
        return Array.from(files).every(
          (file: any) =>
            file.type === 'application/pdf' ||
            file.type === 'application/msword' ||
            file.type ===
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        );
      }, t('candidates.addCandidate.validation.fileFormat'))
  });
}

interface AddCandidateButtonProps {
  jobId: string;
}

export function AddCandidateButton({ jobId }: AddCandidateButtonProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);

  const [processingStarted, setProcessingStarted] = useState(false);
  const [showFileStatusDrawer, setShowFileStatusDrawer] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Create schema with translated messages
  const resumeSchema = createResumeSchema(t);

  const form = useForm<ResumeFormData>({
    resolver: zodResolver(resumeSchema),
    defaultValues: {
      resume: null
    }
  });

  // Load any persistent file statuses for this job when the component mounts
  useEffect(() => {
    const jobSpecificStatuses = getFileStatusesForJob(jobId);
    if (jobSpecificStatuses.length > 0) {
      setFileStatuses(jobSpecificStatuses);
    }
  }, [jobId]);

  // Sync local state to persistent storage whenever it changes
  useEffect(() => {
    // Update persistent storage with current file statuses
    updateFileStatuses(jobId, fileStatuses);
  }, [fileStatuses, jobId]);

  // Handle active processes - count them
  const activeProcesses = fileStatuses.filter(
    (fs) => fs.status === 'uploading'
  ).length;

  // Handle dialog open/close with state preservation
  const handleOpenChange = (newOpen: boolean) => {
    // Get count of error files
    const errorFiles = fileStatuses.filter(
      (fs) => fs.status === 'error'
    ).length;

    // If we're trying to close while uploads are in progress or there are errors
    if (!newOpen && (activeProcesses > 0 || errorFiles > 0)) {
      setShowConfirmClose(true);
      return; // Don't close yet, show confirmation instead
    }

    setOpen(newOpen);

    // Keep processing info if we've started processing and there are still files
    const hasInProgressOrErrorFiles = fileStatuses.some((fs) =>
      ['uploading', 'error'].includes(fs.status)
    );

    // If closing dialog, refresh to get latest candidate data
    if (!newOpen) {
      // Check if we had any successful uploads
      const hasSuccessfulUploads = fileStatuses.some(
        (fs) => fs.status === 'success'
      );

      if (hasSuccessfulUploads || processingStarted) {
        // Refresh to get the latest candidates data
        router.refresh();
      }

      // If nothing is being processed, reset state
      if (!hasInProgressOrErrorFiles && !processingStarted) {
        resetForm();
      }
    }
  };

  // Reset the form and all states
  const resetForm = () => {
    setFileStatuses([]);
    setIsSubmitting(false);
    setIsDragOver(false);
    setProcessingStarted(false);
    form.reset();

    // Also clear the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // Clear completed uploads from persistent store after some time
    setTimeout(() => {
      const persistentStatuses = getFileStatusesForJob(jobId);
      const completedStatuses = persistentStatuses.filter(fs => 
        fs.status === 'success' || fs.status === 'error'
      );
      
      // Remove completed uploads older than 5 minutes
      const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
      completedStatuses.forEach(fs => {
        if (fs.timestamp && fs.timestamp < fiveMinutesAgo) {
          const updatedStatuses = persistentStatuses.filter(s => s.id !== fs.id);
          updateFileStatuses(jobId, updatedStatuses);
        }
      });
    }, 1000);
  };

  // Confirm closing dialog with active uploads
  const confirmClose = () => {
    setShowConfirmClose(false);
    setOpen(false);

    // Refresh to get the latest candidates data (even for in-progress uploads)
    router.refresh();

    // Show the status drawer so user can monitor uploads
    setShowFileStatusDrawer(true);
  };

  // Cancel close attempt
  const cancelClose = () => {
    setShowConfirmClose(false);
  };

  // Cancel button handler - show confirmation if processes are active
  const handleCancel = () => {
    const hasActiveOrErrorFiles = fileStatuses.some(
      (fs) => fs.status === 'uploading' || fs.status === 'error'
    );

    if (activeProcesses > 0) {
      setShowConfirmClose(true);
    } else if (hasActiveOrErrorFiles) {
      // If we have errors but no active processes, confirm before closing
      setShowConfirmClose(true);
    } else {
      handleOpenChange(false);
    }
  };

  const ALLOWED_RESUME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  const handleFileSelect = (files: FileList | null) => {
    if (files && files.length > 0) {
      const allFiles = Array.from(files);
      const invalidFiles = allFiles.filter((f) => !ALLOWED_RESUME_TYPES.includes(f.type));
      if (invalidFiles.length > 0) {
        toast.error(
          `Invalid file type${invalidFiles.length > 1 ? 's' : ''}: ${invalidFiles.map((f) => f.name).join(', ')}. Only PDF, DOC, and DOCX files are allowed.`
        );
      }
      const fileArray = allFiles.filter((f) => ALLOWED_RESUME_TYPES.includes(f.type));
      if (fileArray.length === 0) return;
      const timestamp = Date.now();

      const newFileStatuses = fileArray.map((file) => ({
        id: `${file.name}-${timestamp}-${Math.random().toString(36).substring(2, 9)}`,
        file,
        status: 'idle' as const,
        jobId,
        timestamp,
        progress: 0
      }));

      let uniqueNewFiles: FileStatus[] = [];
      setFileStatuses((prev) => {
        const existingFileNames = prev.map((fs) => fs.file.name);
        uniqueNewFiles = newFileStatuses.filter(
          (fs) => !existingFileNames.includes(fs.file.name)
        );
        return [...prev, ...uniqueNewFiles];
      });

      // Auto-start uploads for new files
      uniqueNewFiles.forEach(f => {
        uploadFile(f);
      });

      // Create a DataTransfer to create a FileList
      const dt = new DataTransfer();

      // Add existing files
      fileStatuses.forEach((fs) => dt.items.add(fs.file));

      // Add new files
      fileArray.forEach((file) => {
        // Only add if not already in the list
        if (!fileStatuses.some((fs) => fs.file.name === file.name)) {
          dt.items.add(file);
        }
      });

      form.setValue('resume', dt.files);
      form.clearErrors('resume');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    handleFileSelect(files);
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const removeFile = (idToRemove: string) => {
    setFileStatuses((prev) => prev.filter((fs) => fs.id !== idToRemove));

    // Update the form value
    const updatedFiles = fileStatuses.filter((fs) => fs.id !== idToRemove);

    if (updatedFiles.length === 0) {
      form.setValue('resume', null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } else {
      // Create a new FileList-like object
      const dt = new DataTransfer();
      updatedFiles.forEach((fs) => dt.items.add(fs.file));
      form.setValue('resume', dt.files);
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

  // Updates upload progress from real bytes transferred to object storage.
  const handleUploadProgress = (fileId: string, percent: number) => {
    setFileStatuses((prev) => {
      const fileStatus = prev.find((fs) => fs.id === fileId);
      if (!fileStatus || fileStatus.status === 'success') {
        return prev;
      }

      const updatedStatus = {
        ...fileStatus,
        status: 'uploading' as const,
        progress: percent
      };

      updateSingleFileStatus(updatedStatus);

      return prev.map((fs) => (fs.id === fileId ? updatedStatus : fs));
    });
  };

  // Function to upload a single file with progress tracking and timeout handling
  const uploadFile = async (fileStatus: FileStatus): Promise<FileStatus> => {
    // Update status to uploading in both local and persistent state
    const uploadingStatus = {
      ...fileStatus,
      status: 'uploading' as const,
      progress: 0,
      timestamp: Date.now()
    };

    setFileStatuses((prev) =>
      prev.map((fs) =>
        fs.id === fileStatus.id ? uploadingStatus : fs
      )
    );

    // Update persistent store immediately
    updateSingleFileStatus(uploadingStatus);

    // Mark that processing has started
    setProcessingStarted(true);

    // Create a promise that will reject after timeout (2 minutes)
    const timeoutPromise = new Promise<never>((_, reject) => {
      const timeoutId = setTimeout(() => {
        reject(
          new Error('Upload timeout: The request took too long to complete')
        );
      }, 120000); // 2 minutes timeout

      // Store the timeout ID so we can clear it if the upload completes
      fileStatus.timeoutId = timeoutId;
    });

    try {
      // Race between the actual upload and the timeout
      const result = await Promise.race([
        uploadResumeWithPresignedUrl({
          file: fileStatus.file,
          createPresign: (payload) =>
            presignCandidateResumeUpload(jobId, payload),
          confirmUpload: (payload) =>
            confirmCandidateResumeUpload(jobId, payload),
          onUploadProgress: ({ percent }) =>
            handleUploadProgress(fileStatus.id, percent)
        }),
        timeoutPromise
      ]);

      // Interpret non-throwing server error shape
      if (result && typeof result === 'object') {
        if (result.success === false || result.error) {
          const message =
            result.error || result.message || 'Failed to upload resume';
          throw new Error(message);
        }
      }

      const uploadResult =
        result && typeof result === 'object' && 'data' in result && result.data
          ? result.data
          : result;

      // Clear timeout if upload was successful
      if (fileStatus.timeoutId) {
        clearTimeout(fileStatus.timeoutId);
      }

      // Update status to success with 100% progress
      const successStatus = {
        ...fileStatus,
        status: 'success' as const,
        progress: 100,
        timestamp: Date.now(),
        errorMessage: undefined,
        errorType: undefined,
        processingId: uploadResult?.processingId,
        candidateId: uploadResult?.candidateId
      };

      setFileStatuses((prev) =>
        prev.map((fs) => (fs.id === fileStatus.id ? successStatus : fs))
      );

      // Update persistent store
      updateSingleFileStatus(successStatus);

      // If the modal is closed, show a toast that the upload finished in background
      if (!open) {
        toast.success(
          `${fileStatus.file.name} uploaded successfully in background`
        );
      }

      return successStatus;
    } catch (error: any) {
      // Clear timeout if it exists
      if (fileStatus.timeoutId) {
        clearTimeout(fileStatus.timeoutId);
      }

      // Use the new error formatting utility for better error messages
      const formattedError = formatServerActionError(error);
  let errorMessage = formattedError;
      let errorType:
        | 'timeout'
        | 'network'
        | 'server'
        | 'size'
        | 'format'
        | 'duplicate'
        | 'parse'
        | 'unknown' = 'unknown';

      // Determine error type based on error message and properties
      if (error.name === 'AbortError' || errorMessage.includes('timeout')) {
        errorType = 'timeout';
        errorMessage = 'Upload timed out. Please try again.';
      } else if (
        errorMessage.includes('network') ||
        errorMessage.includes('Failed to fetch')
      ) {
        errorType = 'network';
        errorMessage = 'Network error. Please check your connection.';
      } else if (
        errorMessage.includes('413') ||
        errorMessage.includes('file too large') ||
        errorMessage.includes('size')
      ) {
        errorType = 'size';
        errorMessage = 'File is too large. Please choose a smaller file.';
      } else if (
        errorMessage.includes('415') ||
        errorMessage.includes('unsupported') ||
        errorMessage.includes('format')
      ) {
        errorType = 'format';
        errorMessage =
          'Unsupported file format. Please upload a PDF, DOC, or DOCX file.';
      } else if (
        errorMessage.includes('409') ||
        errorMessage.includes('duplicate') ||
        errorMessage.includes('already exists')
      ) {
        errorType = 'duplicate';
        errorMessage =
          'This candidate already exists. Please check for duplicates.';
      } else if (errorMessage.includes('Resume already processed')) {
        errorType = 'duplicate';
      } else if (
        errorMessage.includes('422') ||
        errorMessage.includes('parse') ||
        errorMessage.includes('invalid')
      ) {
        errorType = 'parse';
        errorMessage =
          'Could not parse the resume. Please ensure the file is not corrupted.';
      } else if (
        errorMessage.includes('500') ||
        errorMessage.includes('502') ||
        errorMessage.includes('503')
      ) {
        errorType = 'server';
        errorMessage = 'Server error. Please try again later.';
      } else if (
        errorMessage.includes('401') ||
        errorMessage.includes('unauthorized')
      ) {
        errorType = 'server';
        errorMessage =
          'Authentication error. Please refresh the page and try again.';
      }

      // Update status to error with detailed information
      const errorStatus: FileStatus = {
        ...fileStatus,
        status: 'error',
        errorMessage,
        errorType,
        progress: 0, // Reset progress on error
        timestamp: Date.now()
      };

      // Immediately update the local file status
      setFileStatuses((prev) =>
        prev.map((fs) => (fs.id === fileStatus.id ? errorStatus : fs))
      );

      // Update persistent store
      updateSingleFileStatus(errorStatus);

      // Show toast if modal is closed
      if (!open) {
        toast.error(
          `Failed to upload ${fileStatus.file.name}: ${errorMessage}`,
          {
            description:
              errorType === 'network'
                ? 'Check your internet connection'
                : errorType === 'timeout'
                  ? 'The upload timed out'
                  : 'You can retry or try a different file',
            duration: 5000
          }
        );
      }

      return errorStatus;
    }
  };

  // Function to retry a failed upload
  const retryUpload = async (fileStatus: FileStatus) => {
    if (fileStatus.status !== 'error') return;

    // Reset retry count
    const retryStatus = {
      ...fileStatus,
      retryCount: (fileStatus.retryCount || 0) + 1,
      errorMessage: undefined,
      errorType: undefined
    };

    await uploadFile(retryStatus);
  };

  // Handle removing all files (currently commented out in UI)
  // const removeAllFiles = () => {
  //   // Only prompt for confirmation if we have active uploads
  //   const hasActiveUploads = fileStatuses.some(fs => fs.status === 'uploading');

  //   if (hasActiveUploads) {
  //     // Show confirmation dialog before removing files with active uploads
  //     setShowConfirmRemoveAll(true);
  //   } else {
  //     // If no active uploads, remove all files immediately
  //     performRemoveAll();
  //   }
  // };

  // Actually perform the file removal
  const performRemoveAll = () => {
    // Cancel any active uploads by clearing timeouts
    fileStatuses.forEach((fs) => {
      if (fs.timeoutId) {
        clearTimeout(fs.timeoutId);
      }
    });

    // Clear the list
    setFileStatuses([]);

    // Reset form
    form.setValue('resume', null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }


  };

  const onSubmit = async () => {
    try {
      // Get all idle files
      const filesToUpload = fileStatuses.filter((fs) => fs.status === 'idle');

      if (filesToUpload.length === 0) {
        toast.error('Please select at least one resume');
        return;
      }

      // Set processing started flag
      setProcessingStarted(true);

      // Set submitting flag only for the UI state, but we'll still allow further actions
      setIsSubmitting(true);

      // Upload all files concurrently
      const uploadPromises = filesToUpload.map(uploadFile);

      // Use setTimeout to allow the UI to update and show progress
      setTimeout(() => {
        // Reset submitting state so user can add new files while others are uploading
        setIsSubmitting(false);
      }, 1000);

      // Process uploads in background
      Promise.all(uploadPromises)
        .then((results) => {
          // Count successes and errors from results
          const successCount = results.filter(r => r.status === 'success').length;
          const errorCount = results.filter(r => r.status === 'error').length;
          
          // Get current uploading count
          const currentUploadingCount = fileStatuses.filter(
            (fs) => fs.status === 'uploading'
          ).length;

          // Show summary toast if there are results to show
          if (successCount > 0 && errorCount === 0 && currentUploadingCount === 0) {
            toast.success(
              `Successfully added ${successCount} candidate${successCount > 1 ? 's' : ''}`
            );
          } else if (successCount > 0) {
            toast.success(
              `Added ${successCount} candidate${successCount > 1 ? 's' : ''} successfully.`
            );

            if (errorCount > 0) {
              toast.error(
                `${errorCount} file${errorCount > 1 ? 's' : ''} failed to process.`,
                {
                  description:
                    'Check the file list for details and retry options',
                  duration: 5000
                }
              );
            }

            if (currentUploadingCount > 0) {
              toast.info(
                `${currentUploadingCount} file${currentUploadingCount > 1 ? 's' : ''} still processing in background.`
              );
            }
          } else if (errorCount > 0 && successCount === 0) {
            toast.error('Failed to process any resumes');
          }

          // Refresh page to show new candidates
          if (successCount > 0) {
            router.refresh();
          }
        })
        .catch((error) => {
          // This should rarely happen as individual file errors are caught in uploadFile
          toast.error('An unexpected error occurred with the upload batch');
          // Log error in development only
          if (process.env.NODE_ENV !== 'production') {
            // eslint-disable-next-line no-console
            console.error('Batch upload error:', error);
          }
        });
    } catch (error: any) {
      setIsSubmitting(false);
      toast.error(error.message || 'Failed to add candidates');
    }
  };

  // Function to get status icon for a file with progress
  const getFileStatusIcon = (fileStatus: FileStatus) => {
    switch (fileStatus.status) {
      case 'uploading':
        const progress = fileStatus.progress || 0;
        // Create a modern circular progress indicator
        return (
          <div className='relative flex h-9 w-9 items-center justify-center'>
            {/* Background circle */}
            <div className='absolute inset-0 rounded-full bg-amber-100 dark:bg-amber-900/30' />

            {/* Circular progress with animation */}
            <div className='absolute inset-0.5'>
              <svg className='h-full w-full' viewBox='0 0 32 32'>
                <circle
                  cx='16'
                  cy='16'
                  r='14'
                  fill='none'
                  stroke='currentColor'
                  strokeOpacity='0.2'
                  strokeWidth='2.5'
                  className='text-amber-200 dark:text-amber-700'
                />
                {/* Progress circle with rounded ends */}
                <circle
                  cx='16'
                  cy='16'
                  r='14'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='2.5'
                  strokeLinecap='round'
                  className='text-amber-500 dark:text-amber-400'
                  strokeDasharray={2 * Math.PI * 14}
                  strokeDashoffset={2 * Math.PI * 14 * (1 - progress / 100)}
                  transform='rotate(-90 16 16)'
                />
              </svg>
            </div>

            {/* Pulse animation for active uploads */}
            <div className='absolute inset-0 animate-pulse rounded-full bg-amber-300/10 dark:bg-amber-400/10' />

            {/* Progress text in the center */}
            <div className='z-10 flex items-center justify-center'>
              <span className='text-xs font-medium text-amber-700 dark:text-amber-300'>
                {progress}%
              </span>
            </div>
          </div>
        );

      case 'success':
        return (
          <div className='flex h-7 w-7 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30'>
            <Check className='h-4 w-4 text-green-600 dark:text-green-400' />
          </div>
        );

      case 'error':
        return (
          <div className='flex h-7 w-7 items-center justify-center rounded-full border border-red-200 bg-red-100 dark:border-red-800 dark:bg-red-900/30'>
            <X className='h-4 w-4 text-red-600 dark:text-red-400' />
          </div>
        );

      default:
        return null;
    }
  };

  // Function to get file type icon with dark mode support
  const getFileTypeIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();

    if (extension === 'pdf') {
      return (
        <div className='rounded bg-red-100 p-1 text-red-700 dark:bg-red-900/30 dark:text-red-400'>
          <FileText className='h-5 w-5' />
        </div>
      );
    } else if (['doc', 'docx'].includes(extension || '')) {
      return (
        <div className='rounded bg-blue-100 p-1 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'>
          <FileText className='h-5 w-5' />
        </div>
      );
    }

    return (
      <div className='rounded bg-gray-100 p-1 text-gray-700 dark:bg-gray-800 dark:text-gray-400'>
        <FileText className='h-5 w-5' />
      </div>
    );
  };

  // Function to display time since file was added/processed
  const getTimeDisplay = (timestamp?: number) => {
    if (!timestamp) return '';

    const seconds = Math.floor((Date.now() - timestamp) / 1000);

    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;

    return `${Math.floor(seconds / 86400)}d ago`;
  };

  const hasFilesToUpload = fileStatuses.some((fs) => fs.status === 'idle');
  const isAnyFileUploading = fileStatuses.some(
    (fs) => fs.status === 'uploading'
  );

  // Get counts from both local state and persistent store
  const localUploadingCount = fileStatuses.filter(
    (fs) => fs.status === 'uploading'
  ).length;
  const localErrorCount = fileStatuses.filter(
    (fs) => fs.status === 'error'
  ).length;

  // Check persistent store for background uploads when modal is closed
  const persistentCounts = getUploadCounts(jobId);

  // Use local counts when modal is open, persistent counts when closed
  const uploadingCount = open ? localUploadingCount : persistentCounts.uploading;
  const errorCount = open ? localErrorCount : persistentCounts.error;

  // Function to render upload status badges
  const renderUploadBadge = () => {
    const badges = [];

    if (uploadingCount > 0) {
      badges.push(
        <Badge
          key='uploading'
          variant='outline'
          className={cn(
            'ml-2 border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
            'animate-pulse'
          )}
        >
          {uploadingCount} uploading
        </Badge>
      );
    }

    if (errorCount > 0) {
      badges.push(
        <Badge
          key='error'
          variant='outline'
          className='ml-2 border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-400'
        >
          {errorCount} failed
        </Badge>
      );
    }

    return badges.length > 0 ? badges : null;
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button className='relative' size="sm">
            <Upload className='mr-2 h-4 w-4' />
            <span className='hidden sm:inline'>Upload Resume</span>
            <span className='sm:hidden'>Upload</span>
            {!open && uploadingCount > 0 && (
              <span className='absolute -top-1 -right-1 flex h-3 w-3'>
                <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75'></span>
                <span className='relative inline-flex h-3 w-3 rounded-full bg-amber-500'></span>
              </span>
            )}
          </Button>
        </DialogTrigger>
        <DialogContent className='w-full max-w-[95vw] sm:max-w-[650px]'>
          <DialogHeader>
            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <div className='mb-2 flex items-center justify-between'>
                  <DialogTitle className='text-center sm:text-left'>
                    {t('candidates.addCandidate.title')}
                  </DialogTitle>
                  {/* {fileStatuses.length > 0 && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      onClick={removeAllFiles}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Remove All
                    </Button>
                  )} */}
                </div>
                <DialogDescription className='text-center sm:text-left'>
                  {t('candidates.addCandidate.description')}
                </DialogDescription>
              </div>
              {renderUploadBadge()}
            </div>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
              <FormField
                control={form.control}
                name='resume'
                render={() => (
                  <FormItem>
                    <FormLabel className='block text-center sm:text-left'>
{t('candidates.addCandidate.uploadArea.title')}
                    </FormLabel>
                    <FormControl>
                      <div className='space-y-4'>
                        {/* Drag and Drop Zone */}
                        <div
                          className={cn(
                            'relative cursor-pointer rounded-lg border-2 border-dashed p-4 text-center transition-all duration-200 sm:p-6',
                            isDragOver
                              ? 'border-primary bg-primary/5 scale-[1.02]'
                              : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50',
                            fileStatuses.length > 0 &&
                              'border-primary bg-primary/5'
                          )}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          onClick={handleClick}
                        >
                          <input
                            ref={fileInputRef}
                            type='file'
                            accept='.pdf,.doc,.docx'
                            multiple
                            onChange={(e) => handleFileSelect(e.target.files)}
                            className='hidden'
                          />

                          {fileStatuses.length === 0 ? (
                            <div className='space-y-3 sm:space-y-4'>
                              <div className='bg-primary/10 mx-auto flex h-12 w-12 items-center justify-center rounded-full sm:h-16 sm:w-16'>
                                <Upload className='text-primary h-5 w-5 sm:h-7 sm:w-7' />
                              </div>
                              <div className='space-y-1 sm:space-y-2'>
                                <p className='text-base font-medium sm:text-lg'>
                                  {t('candidates.addCandidate.uploadArea.description')}
                                </p>
                                <p className='text-muted-foreground text-xs sm:text-sm'>
                                  {t('candidates.addCandidate.uploadArea.clickToBrowse')}
                                </p>
                                <p className='text-muted-foreground text-xs'>
                                  {t('candidates.addCandidate.uploadArea.supportedFormats')}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className='space-y-3 sm:space-y-4'>
                              <div className='bg-primary/10 mx-auto flex h-12 w-12 items-center justify-center rounded-full sm:h-16 sm:w-16'>
                                <FileText className='text-primary h-6 w-6 sm:h-8 sm:w-8' />
                              </div>
                              <div className='space-y-1 sm:space-y-2'>
                                <p className='text-primary text-base font-medium sm:text-lg'>
                                  {fileStatuses.length} File
                                  {fileStatuses.length > 1 ? 's' : ''} Selected
                                </p>
                                <p className='text-muted-foreground pb-1 text-xs sm:pb-2'>
                                  Click to select different files
                                </p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* File List - Separate from drop zone */}
                        {fileStatuses.length > 0 && (
                          <div className='space-y-2'>
                            {/* Header with file count and Remove All button */}
                            <div className='mb-1 flex items-center justify-between'>
                              <div className='text-muted-foreground text-sm'>
                                {fileStatuses.length}{' '}
                                {fileStatuses.length === 1 ? 'file' : 'files'}{' '}
                                selected
                              </div>
                              <Button
                                type='button'
                                variant='outline'
                                size='sm'
                                className='h-7 text-xs'
                                onClick={() => {
                                  setFileStatuses([]);
                                  form.setValue('resume', null);
                                  if (fileInputRef.current) {
                                    fileInputRef.current.value = '';
                                  }
                                }}
                              >
                                <X className='mr-1 h-3.5 w-3.5' /> Remove All
                              </Button>
                            </div>
                            <div className='max-h-[180px] overflow-y-auto rounded-lg border p-2 sm:max-h-[280px]'>
                              <TooltipProvider>
                                {fileStatuses.map((fileStatus) => (
                                  <div
                                    key={fileStatus.id}
                                    className={cn(
                                      'bg-card rounded-lg p-2 flex flex-col transition-all mt-2 sm:p-3',
                                      fileStatus.status === 'success' &&
                                        'border border-green-200 bg-green-50/30 dark:border-green-800 dark:bg-green-900/10',
                                      fileStatus.status === 'error' &&
                                        'border border-red-200 bg-red-50/30 dark:border-red-800 dark:bg-red-900/10',
                                      fileStatus.status === 'uploading' &&
                                        'border border-amber-200 bg-amber-50/30 dark:border-amber-800 dark:bg-amber-900/10',
                                      fileStatus.status === 'idle' &&
                                        'border border-gray-200 dark:border-gray-800'
                                    )}
                                  >
                                    <div className='flex items-center justify-between gap-2'>
                                      <div className='flex min-w-0 flex-1 items-center space-x-2 sm:space-x-3'>
                                        {getFileTypeIcon(fileStatus.file.name)}
                                        <div className='min-w-0 flex-1 text-left'>
                                          <p className='truncate text-xs font-medium sm:text-sm max-w-[18.75rem]'>
                                            {fileStatus.file.name}
                                          </p>
                                          <div className='flex items-center gap-2'>
                                            <p className='text-muted-foreground text-[10px] sm:text-xs'>
                                              {formatFileSize(
                                                fileStatus.file.size
                                              )}
                                            </p>
                                            {fileStatus.status ===
                                              'uploading' && (
                                              <span className='animate-pulse text-[10px] text-amber-600 dark:text-amber-400'>
                                                Uploading...
                                              </span>
                                            )}
                                            {fileStatus.status ===
                                              'success' && (
                                              <span className='text-[10px] text-green-600 dark:text-green-400'>
                                                Uploaded
                                              </span>
                                            )}
                                            {fileStatus.status === 'error' && (
                                              <span className='text-destructive text-[10px] font-semibold'>
                                                Failed
                                              </span>
                                            )}

                                          </div>
                                          {fileStatus.status === 'error' &&
                                              fileStatus.errorMessage && (
                                                <div className='mt-1 flex items-center space-x-1 text-xs text-red-600'>
                                                  <p>{fileStatus.errorMessage}</p>
                                                <p className='mt-1 text-xs text-red-600'>
                                                  {fileStatus.errorType ===
                                                  'timeout'
                                                    ? 'Try again with a smaller file.'
                                                    : fileStatus.errorType ===
                                                        'network'
                                                      ? 'Check your internet connection.'
                                                      : fileStatus.errorType ===
                                                          'format'
                                                        ? 'Only PDF, DOC and DOCX are supported.'
                                                        : fileStatus.errorType ===
                                                            'size'
                                                          ? 'Maximum file size is 10MB.'
                                                          : fileStatus.errorType ===
                                                              'duplicate'
                                                            ? 'This candidate already exists.'
                                                            : fileStatus.errorType ===
                                                                'parse'
                                                              ? 'Try a different format or file.'
                                                              : 'Click retry to attempt again.'}
                                                </p>
                                            
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                      <div className='ml-2 flex flex-shrink-0 items-center space-x-2 sm:space-x-3'>
                                        {/* Status indicator */}
                                        {getFileStatusIcon(fileStatus)}

                                        {/* Error icon + tooltip */}
                                     

                                        {/* Retry button for failed uploads */}
                                        {fileStatus.status === 'error' && (
                                          <Tooltip>
                                            <TooltipTrigger asChild>
                                              <Button
                                                type='button'
                                                variant='ghost'
                                                size='sm'
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  retryUpload(fileStatus);
                                                }}
                                                className='hover:bg-primary/10 hover:text-primary h-6 w-6 rounded-full p-0 sm:h-8 sm:w-8'
                                              >
                                                <RefreshCcw className='h-3 w-3 sm:h-3.5 sm:w-3.5' />
                                              </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                              <p>Retry</p>
                                            </TooltipContent>
                                          </Tooltip>
                                        )}

                                        {/* Remove button */}
                                        <Button
                                          type='button'
                                          variant='ghost'
                                          size='sm'
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            removeFile(fileStatus.id);
                                          }}
                                          className='hover:bg-destructive/10 hover:text-destructive h-6 w-6 rounded-full p-0 sm:h-8 sm:w-8'
                                          disabled={
                                            fileStatus.status === 'uploading'
                                          }
                                        >
                                          <X className='h-3 w-3 sm:h-4 sm:w-4' />
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </TooltipProvider>
                            </div>
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className='flex justify-end space-x-3 border-t pt-4'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={handleCancel}
                  disabled={isSubmitting}
                  className='px-2 sm:px-4'
                >
                  {t('candidates.addCandidate.buttons.cancel')}
                </Button>
                <Button
                  type='button'
                  onClick={onSubmit}
                  disabled={
                    isSubmitting || isAnyFileUploading || !hasFilesToUpload
                  }
                  className='min-w-[90px] sm:min-w-[160px]'
                >
                  {isSubmitting || isAnyFileUploading ? (
                    <>
                      <Loader2 className='mr-1 h-3 w-3 animate-spin sm:mr-2 sm:h-4 sm:w-4' />
                      {t('candidates.addCandidate.buttons.uploading')}
                    </>
                  ) : (
                    <>
                      <Upload className='mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4' />
                      {t('candidates.addCandidate.buttons.upload')}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog for Closing During Upload */}
      <AlertDialog open={showConfirmClose} onOpenChange={setShowConfirmClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('candidates.addCandidate.confirmDialog.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('candidates.addCandidate.confirmDialog.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelClose}>{t('candidates.addCandidate.confirmDialog.cancelButton')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmClose}>
              {t('candidates.addCandidate.confirmDialog.closeButton')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

  
    </>
  );
}
