import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

interface ProcessingProgress {
  candidateId: number;
  progress: number;
  timestamp: string;
  eventType: string; // This will now be the stage name (SOURCING, SCREENING, etc.)
  status?: string; // New field for event stream status: 'COMPLETED', 'FAILED', 'RETRYING', 'IN_PROGRESS'
  error?: string; // Human-readable failure reason from the backend, when status is a FAILED variant
}

interface CandidateProcessingState {
  // Connection state
  isConnected: boolean;
  connectionError: string | null;

  // Processing data
  processingCandidates: Map<number, ProcessingProgress>;

  // Actions
  setConnectionState: (connected: boolean, error?: string) => void;
  updateCandidateProgress: (
    candidateId: number,
    progress: number,
    eventType: string,
    timestamp: string,
    status?: string,
    error?: string
  ) => void;
  getCandidateProgress: (candidateId: number) => ProcessingProgress | null;
  clearCandidateProgress: (candidateId: number) => void;
  clearAllProgress: () => void;
}

export const useCandidateProcessingStore = create<CandidateProcessingState>()(
  subscribeWithSelector((set, get) => ({
    isConnected: false,
    connectionError: null,
    processingCandidates: new Map(),

    setConnectionState: (connected, error) =>
      set({ isConnected: connected, connectionError: error || null }),

    updateCandidateProgress: (candidateId, progress, eventType, timestamp, status, error) =>
      set((state) => {
        const newMap = new Map(state.processingCandidates);
        const progressData = {
          candidateId,
          progress,
          eventType,
          timestamp,
          status,
          error
        };
        
        newMap.set(candidateId, progressData);
        return { processingCandidates: newMap };
      }),

    getCandidateProgress: (candidateId) => {
      const state = get();
      return state.processingCandidates.get(candidateId) || null;
    },

    clearCandidateProgress: (candidateId) =>
      set((state) => {
        const newMap = new Map(state.processingCandidates);
        newMap.delete(candidateId);
        return { processingCandidates: newMap };
      }),

    clearAllProgress: () => set({ processingCandidates: new Map() })
  }))
);
