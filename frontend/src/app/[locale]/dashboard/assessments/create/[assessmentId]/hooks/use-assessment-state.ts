'use client';

import { useState, useEffect, useCallback } from 'react';
import { getAssessmentDetails } from '@/lib/actions/assessment';
import { toast } from 'sonner';

// Assessment status constants
export const ASSESSMENT_STATUS = [
  { id: 1, name: 'Expired' },
  { id: 2, name: 'Active' },
  { id: 3, name: 'Started' },
  { id: 8, name: 'Draft' }
];

interface UseAssessmentStateProps {
  assessmentId: number;
  initialData?: any;
}

export function useAssessmentState({ assessmentId, initialData }: UseAssessmentStateProps) {
  const [assessmentData, setAssessmentData] = useState(initialData?.assessment || {});
  const [originalData, setOriginalData] = useState(initialData?.assessment || {});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Check if there are unsaved changes
  const checkForChanges = useCallback(() => {
    const hasChanges = JSON.stringify(assessmentData) !== JSON.stringify(originalData);
    setHasUnsavedChanges(hasChanges);
  }, [assessmentData, originalData]);

  // Effect to check for changes whenever assessmentData changes
  useEffect(() => {
    checkForChanges();
  }, [checkForChanges]);

  // Handle field changes with optimized updates
  const handleFieldChange = useCallback((field: string, value: any) => {
    // For boolean fields like shuffle_options, ensure we're toggling correctly
    let newValue = value;
    if (
      typeof value === 'boolean' ||
      field === 'shuffle_options' ||
      field === 'auto_select_question'
    ) {
      newValue = Boolean(value);
    }

    // Update local state immediately for UI responsiveness
    setAssessmentData((prev: any) => {
      const updated = {
        ...prev,
        [field]: newValue
      };

      // Suggest a default end date (1 year out) when start changes and the user
      // hasn't set an end date themselves — never overwrite an explicit end date.
      if (
        field === 'assessment_start_time' &&
        newValue &&
        !prev.assessment_end_time
      ) {
        const startDate = new Date(newValue);
        const endDate = new Date(startDate);
        endDate.setFullYear(startDate.getFullYear() + 1);
        updated.assessment_end_time = endDate.toISOString();
      }

      return updated;
    });
  }, []);

  // Refresh assessment data from server
  const refreshAssessmentData = useCallback(async () => {
    setIsLoading(true);
    try {
      const refreshedData = await getAssessmentDetails(assessmentId);
      if (refreshedData?.assessment) {
        setAssessmentData(refreshedData.assessment);
        setOriginalData(refreshedData.assessment);
        setHasUnsavedChanges(false);
      }
    } catch (error) {
      toast.error('Failed to refresh assessment data.');
    } finally {
      setIsLoading(false);
    }
  }, [assessmentId]);

  // Reset changes to original data
  const resetChanges = useCallback(() => {
    setAssessmentData({ ...originalData });
    setHasUnsavedChanges(false);
  }, [originalData]);

  // Update original data after successful save
  const markAsSaved = useCallback(() => {
    setOriginalData({ ...assessmentData });
    setHasUnsavedChanges(false);
  }, [assessmentData]);

  // Get status badge properties
  const getStatusBadgeProps = useCallback((statusId: number) => {
    switch (statusId) {
      case 1: // Expired
        return { variant: 'destructive' as const };
      case 2: // Active
        return { variant: 'default' as const };
      case 3: // Started
        return {
          variant: 'secondary' as const,
          className: 'bg-blue-100 text-blue-800 hover:bg-blue-100'
        };
      case 8: // Draft
        return { variant: 'outline' as const };
      default:
        return { variant: 'outline' as const };
    }
  }, []);

  // Get status name by ID
  const getStatusName = useCallback((statusId: number) => {
    const status = ASSESSMENT_STATUS.find((s) => s.id === statusId);
    return status ? status.name : 'Unknown';
  }, []);

  return {
    assessmentData,
    originalData,
    hasUnsavedChanges,
    isLoading,
    handleFieldChange,
    refreshAssessmentData,
    resetChanges,
    markAsSaved,
    getStatusBadgeProps,
    getStatusName
  };
}