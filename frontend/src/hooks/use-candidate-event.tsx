'use client';

import { useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { EventSource } from 'extended-eventsource';
import { toast } from 'sonner';
import { revalidateTagFetch } from '@/lib/actions/candidate';
import { useCandidateProcessingStore } from '@/store/candidate-processing-store';

interface CandidateUpdateData {
  candidateId: number;
  eventType: string;
  timestamp: string;
  data: {
    progressPercent?: number;
    [key: string]: any;
  };
}

const FAILED_STATUSES = new Set([
  'FAILED',
  'CANDIDATE_FAILED',
  'STAGE_FAILED',
  'LEVEL_FAILED',
  'LEVEL_FAILED_MAX_ATTEMPTS',
  'STAGE_FAILED_MAX_ATTEMPTS',
  'CANDIDATE_FAILED_MAX_ATTEMPTS',
  'QUEUE_FAILED',
  // Emitted by the sourcing worker's generic catch (sourcingInterface.js)
  'ERROR',
  'UNRECOVERABLE_ERROR'
]);

export function useCandidateEvents(jobId: number) {
  const session = useSession();
  const eventSourceRef = useRef<EventSource | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { setConnectionState, updateCandidateProgress, clearAllProgress } =
    useCandidateProcessingStore();

  // Create stable refs for store functions to avoid dependency issues
  const setConnectionStateRef = useRef(setConnectionState);
  const updateCandidateProgressRef = useRef(updateCandidateProgress);
  const clearAllProgressRef = useRef(clearAllProgress);

  // Update refs when functions change
  useEffect(() => {
    setConnectionStateRef.current = setConnectionState;
    updateCandidateProgressRef.current = updateCandidateProgress;
    clearAllProgressRef.current = clearAllProgress;
  }, [setConnectionState, updateCandidateProgress, clearAllProgress]);

  useEffect(() => {
    const accessToken = session.data?.accessToken;
    if (!accessToken || !jobId || session.status === 'loading') {
      return;
    }

    // Close existing connection if any
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    // Clear any pending timeouts
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    const url = `${process.env.NEXT_PUBLIC_API_URL}/sse/jobs/${jobId}/updates?currentOrgId=${session.data?.user.currentOrganizationId}`;

    const eventSource = new EventSource(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      retry: 3000
    });

    eventSourceRef.current = eventSource;

    // Handle connection events
    eventSource.addEventListener('connected', () => {
      setConnectionStateRef.current(true);
    });

    // Handle candidate updates
    eventSource.addEventListener('candidateUpdate', (event: MessageEvent) => {
      try {
        const updateData: CandidateUpdateData = JSON.parse(event.data);

        // Validate required fields
        if (!updateData.candidateId || !updateData.eventType || !updateData.timestamp) {
          return;
        }

        // Handle stage progress events - eventType is now the stage name
        if (updateData.data?.progressPercent !== undefined || updateData.data?.status) {
          // Clean up eventType (remove trailing spaces)
          const cleanEventType = updateData.eventType.trim();
          const status = updateData.data?.status?.trim().toUpperCase();
          const errorMessage = updateData.data?.message || updateData.data?.error;

          updateCandidateProgressRef.current(
            updateData.candidateId,
            updateData.data.progressPercent || 0, // Default to 0 if no progress
            cleanEventType,
            updateData.timestamp,
            updateData.data?.status, // Pass the status field
            status && FAILED_STATUSES.has(status) ? errorMessage : undefined
          );

          if (status && FAILED_STATUSES.has(status) && errorMessage) {
            toast.error(errorMessage);
          }

          // If progress is 100% or we have a final status, clear it after a delay to show completion
          if (updateData.data.progressPercent === 100 ||
              (status && (status === 'COMPLETED' || status === 'DUPLICATE' || FAILED_STATUSES.has(status)))) {
            timeoutRef.current = setTimeout(() => {
              revalidateTagFetch(`candidate/${updateData.candidateId}`);
            }, 2000);
          }
        } else {
          // Only revalidate if no progress data (avoid duplicate calls)
          revalidateTagFetch(`candidate/${updateData.candidateId}`);
        }
      } catch (error) {
        // Error handling without console
        setConnectionStateRef.current(false, 'Failed to parse candidate update');
      }
    });
    
    // Handle job updates (for resume processing progress, etc.)
    eventSource.addEventListener('jobUpdate', (event: MessageEvent) => {
      try {
        const updateData = JSON.parse(event.data);
        
        // Validate candidateId exists
        if (!updateData.candidateId) {
          return;
        }
        
        // If we have progress percent data in the event OR we have a status update
        if (updateData.progressPercent !== undefined || updateData.status) {
          // Clean eventType and update the candidate progress
          const cleanEventType = updateData.eventType?.trim();
          if (cleanEventType && updateData.timestamp) {
            const status = updateData.status?.trim().toUpperCase();
            const errorMessage = updateData.message || updateData.error;

            updateCandidateProgressRef.current(
              updateData.candidateId,
              updateData.progressPercent || 0, // Default to 0 if no progress
              cleanEventType,
              updateData.timestamp,
              updateData.status, // Pass the status field from the event
              status && FAILED_STATUSES.has(status) ? errorMessage : undefined
            );

            if (status && FAILED_STATUSES.has(status) && errorMessage) {
              toast.error(errorMessage);
            }

            // If progress is 100% or we have a final status, refresh data after a short delay
            if (updateData.progressPercent === 100 || 
                (status && (status === 'COMPLETED' || status === 'DUPLICATE' || FAILED_STATUSES.has(status)))) {
              timeoutRef.current = setTimeout(() => {
                revalidateTagFetch(`candidate/${updateData.candidateId}`);
              }, 2000);
            }
          }
        } else {
          // Only revalidate if no progress data and we have candidateId
          revalidateTagFetch(`candidate/${updateData.candidateId}`);
        }
      } catch (error) {
        setConnectionStateRef.current(false, 'Failed to parse job update');
      }
    });

    // Handle ping events
    eventSource.addEventListener('ping', (event: MessageEvent) => {
      try {
        JSON.parse(event.data); // Just validate the JSON, don't log
      } catch (error) {
        setConnectionStateRef.current(false, 'Failed to parse ping');
      }
    });

    // Handle errors
    eventSource.onerror = () => {
      setConnectionStateRef.current(false, 'Connection failed');
      
      // Don't close immediately on error, let EventSource handle reconnection
      if (eventSource.readyState === 2) { // 2 = CLOSED state
        eventSource.close();
      }
    };

    // Handle connection open
    eventSource.onopen = () => {
      setConnectionStateRef.current(true);
    };

    return () => {
      setConnectionStateRef.current(false);
      clearAllProgressRef.current();
      
      // Clear any pending timeouts
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [
    session.data?.accessToken,
    session.status,
    jobId
    // Removed store functions from dependencies to prevent unnecessary re-renders
  ]);

  return {
    disconnect: () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        setConnectionStateRef.current(false);
        clearAllProgressRef.current();
      }
      
      // Clear any pending timeouts
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    }
  };
}
