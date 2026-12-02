export interface ProcessingProgress {
  candidateId: number;
  progress: number;
  timestamp: string;
  eventType: string;
  status?: string; // Add status field for enhanced real-time updates
}
