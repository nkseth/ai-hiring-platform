/**
 * Upload Store
 * 
 * A simple store for managing persistent file uploads across components
 * In a production environment, this would be implemented with Zustand or Redux
 */

// File upload status type
export type FileStatus = {
  id: string;
  file: File;
  status: 'idle' | 'uploading' | 'success' | 'error';
  errorMessage?: string;
  errorType?: 'timeout' | 'network' | 'server' | 'size' | 'format' | 'duplicate' | 'parse' | 'unknown';
  jobId?: string; // Track which job this file is for
  timestamp?: number; // When the file was added/processed
  progress?: number; // Upload progress percentage (0-100)
  timeoutId?: NodeJS.Timeout; // For handling request timeouts
  retryCount?: number; // Track number of retry attempts
  processingId?: string | number; // Backend queue/processing identifier (202 Accepted)
  candidateId?: number;  // Candidate id created for this resume
};

// Storage for ongoing uploads across component remounts
let persistentFileStatuses: FileStatus[] = [];

export function getFileStatusesForJob(jobId: string): FileStatus[] {
  return persistentFileStatuses.filter(fs => fs.jobId === jobId);
}

export function updateFileStatuses(jobId: string, statuses: FileStatus[]): void {
  // Remove existing statuses for this job
  persistentFileStatuses = [
    ...persistentFileStatuses.filter(fs => fs.jobId !== jobId),
    // Add new statuses with job ID
    ...statuses.map(fs => ({ ...fs, jobId }))
  ];
}

// Update a single file status in persistent store
export function updateSingleFileStatus(fileStatus: FileStatus): void {
  const index = persistentFileStatuses.findIndex(fs => fs.id === fileStatus.id);
  if (index !== -1) {
    persistentFileStatuses[index] = fileStatus;
  } else {
    persistentFileStatuses.push(fileStatus);
  }
}

export function removeFileStatus(id: string): void {
  persistentFileStatuses = persistentFileStatuses.filter(fs => fs.id !== id);
}

export function clearFileStatuses(jobId: string): void {
  persistentFileStatuses = persistentFileStatuses.filter(fs => fs.jobId !== jobId);
}

// Get counts of uploads by status
export function getUploadCounts(jobId: string): { 
  uploading: number; 
  completed: number; 
  error: number; 
  total: number;
} {
  const jobStatuses = persistentFileStatuses.filter(fs => fs.jobId === jobId);
  
  return {
    uploading: jobStatuses.filter(fs => fs.status === 'uploading').length,
    completed: jobStatuses.filter(fs => fs.status === 'success').length,
    error: jobStatuses.filter(fs => fs.status === 'error').length,
    total: jobStatuses.length
  };
}

// Clean up old completed uploads (older than specified minutes)
export function cleanupOldUploads(jobId: string, minutesOld: number = 30): void {
  const cutoffTime = Date.now() - (minutesOld * 60 * 1000);
  
  persistentFileStatuses = persistentFileStatuses.filter(fs => {
    // Keep files that don't belong to this job
    if (fs.jobId !== jobId) return true;
    
    // Keep files that are still uploading
    if (fs.status === 'uploading') return true;
    
    // Keep files that don't have a timestamp or are recent
    if (!fs.timestamp || fs.timestamp > cutoffTime) return true;
    
    // Remove old completed or error files
    return false;
  });
}
