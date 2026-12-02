'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { getVerificationStatus } from '@/lib/actions/verify-organization';
import type { VerificationStatus } from '../types';

export const useVerificationStatus = () => {
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch function without useCallback to avoid dependency issues
  const fetchVerificationStatus = async (showLoading = false, showRefreshing = false) => {
    try {
      if (showLoading) setIsLoading(true);
      if (showRefreshing) setIsRefreshing(true);
      const result = await getVerificationStatus();
      
      // Check if result is an error object
      if (result && typeof result === 'object' && result.error) {
        setError(result.message || 'Failed to load verification status');
        return;
      }
      
      // Only update if component is still mounted and we have valid data
      setVerificationStatus(result);
      setError(null);
      
    } catch (err: any) {
      setError(err.message || 'Failed to load verification status');
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
      if (showRefreshing) {
        setIsRefreshing(false);
      }
    }
  };

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchVerificationStatus(false, true);
  }, []);

  // Initial load - only runs once
  useEffect(() => {
    fetchVerificationStatus(true);
  }, []);

  // Auto-refresh setup - separate effect
  useEffect(() => {
    // Clear existing interval first
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Set up new interval if conditions are met
    if (verificationStatus && verificationStatus.status !== 'APPROVED') {
      intervalRef.current = setInterval(() => {
        fetchVerificationStatus(false);
      }, 5000); // 5 seconds
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verificationStatus?.status]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    verificationStatus,
    error,
    isLoading,
    isRefreshing,
    refresh: handleRefresh,
  };
};
