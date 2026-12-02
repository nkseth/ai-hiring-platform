'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { processingStatus } from '@/lib/actions/candidate';
import type { ProcessingStatusEvent } from '@/types/candidate';
import { formatServerActionError } from '@/lib/error-handling';

export function useProcessingStatus(queueId: number | null) {
  const [status, setStatus] = useState<ProcessingStatusEvent | null>(null);
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Function to fetch the processing status
  const fetchStatus = useCallback(async () => {
    if (!queueId) return;

    try {
      const data = await processingStatus(queueId);
      setStatus(data);

      // Stop polling if status is no longer IN_PROGRESS
      if (data.status !== 'PROCESSING') {
        setIsPolling(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    } catch (err) {
      const errorMessage = formatServerActionError(err);
      setError(new Error(errorMessage));
      setIsPolling(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [queueId]);

  // Start polling
  const startPolling = useCallback(() => {
    if (isPolling || !queueId) return;

    setIsPolling(true);
    fetchStatus(); // Fetch immediately once

    // Then set up interval for subsequent fetches
    intervalRef.current = setInterval(fetchStatus, 2000);
  }, [isPolling, queueId, fetchStatus]);

  // Stop polling
  const stopPolling = useCallback(() => {
    setIsPolling(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Auto-start polling when queueId changes
  useEffect(() => {
    if (queueId) {
      startPolling();
    } else {
      stopPolling();
    }

    return () => {
      stopPolling();
    };
  }, [queueId, startPolling, stopPolling]);

  return {
    status,
    isPolling,
    error,
    startPolling,
    stopPolling
  };
}

// 'use client';

// import { useEffect } from 'react';
