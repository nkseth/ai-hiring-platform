'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  updateAssessment,
  addRandomQuestionsToAssessment,
  createAssessment
} from '@/lib/actions/assessment';

interface UseAssessmentActionsProps {
  assessmentId: number;
  assessmentData: any;
  originalData: any;
  hasUnsavedChanges: boolean;
  markAsSaved: () => void;
  resetChanges: () => void;
  refreshAssessmentData: () => Promise<void>;
}

export function useAssessmentActions({
  assessmentId,
  assessmentData,
  originalData,
  hasUnsavedChanges,
  markAsSaved,
  resetChanges,
  refreshAssessmentData
}: UseAssessmentActionsProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Validation function (end date validation removed as it's auto-calculated)
  const validateDateTime = useCallback(() => {
    // Basic validation can be added here if needed
    return true;
  }, []);

  // Helper function to ensure proper ISO format with .000Z
  const formatToISO = useCallback((dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toISOString();
  }, []);

  // Helper function to build update data, defaulting end time only when unset
  const buildUpdateData = useCallback((data: Record<string, any>) => {
    const updateData: Record<string, any> = {
      assessment_id: assessmentId,
      ...data
    };

    const oneYearAfter = (start: string) => {
      const startDate = new Date(start);
      const endDate = new Date(startDate);
      endDate.setFullYear(startDate.getFullYear() + 1);
      return formatToISO(endDate.toISOString());
    };

    const startTime =
      data.assessment_start_time || originalData.assessment_start_time;
    // Prefer an explicit end time (new edit or existing value); fall back to
    // start + 1 year only when the assessment has no end time at all.
    const endTime =
      data.assessment_end_time || originalData.assessment_end_time;

    if (startTime) {
      updateData.assessment_start_time = formatToISO(startTime);
      updateData.assessment_end_time = endTime
        ? formatToISO(endTime)
        : oneYearAfter(startTime);
    }

    return updateData;
  }, [assessmentId, originalData, formatToISO]);

  // Save changes with optimized change detection
  const handleSave = useCallback(async () => {
    if (!hasUnsavedChanges) {
      toast.info('No changes to save');
      return;
    }

    // Validate date/time before saving
    if (!validateDateTime()) {
      return;
    }

    setIsSaving(true);

    try {
      // Find the changed fields by comparing with original data
      const changedFields: Record<string, any> = {};

      Object.keys(assessmentData).forEach((key) => {
        if (assessmentData[key] !== originalData[key]) {
          changedFields[key] = assessmentData[key];
        }
      });

      // Handle auto_select_question separately if it changed
      if ('auto_select_question' in changedFields) {
        const autoSelectData = {
          assessment_id: assessmentId,
          auto_select_question: changedFields.auto_select_question
        };
        await addRandomQuestionsToAssessment(autoSelectData);

        // Remove auto_select_question from changed fields
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { auto_select_question: _, ...otherChanges } = changedFields;

        if (Object.keys(otherChanges).length > 0) {
          // Handle other updates
          const updateData = buildUpdateData(otherChanges);
          await updateAssessment(updateData);
        }
      } else if (Object.keys(changedFields).length > 0) {
        // Handle regular field updates
        const updateData = buildUpdateData(changedFields);
        await updateAssessment(updateData);
      }

      toast.success('Changes saved successfully');
      markAsSaved();

      // Optionally refresh data from server to ensure consistency
      await refreshAssessmentData();
    } catch (error) {
      toast.error('Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [
    hasUnsavedChanges,
    assessmentData,
    originalData,
    validateDateTime,
    assessmentId,
    buildUpdateData,
    markAsSaved,
    refreshAssessmentData
  ]);

  // Cancel changes
  const handleCancel = useCallback(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    resetChanges();
    toast.info('Changes cancelled');
  }, [hasUnsavedChanges, resetChanges]);

  // Create assessment with validation
  const handleCreateAssessment = useCallback(async () => {
    setIsCreating(true);

    try {
      const updateData: Record<string, any> = {
        assessment_id: assessmentId,
        assessment_status: 2
      };
      if (assessmentData.assessment_status === 8) {
        await createAssessment(updateData);
        toast.success('Assessment created successfully!');
      } else {
        toast.success('Assessment updated successfully!');
      }
      router.push('/dashboard/assessments');
    } catch (error) {
      toast.error('Failed to create assessment. Please try again.');
    } finally {
      setIsCreating(false);
    }
  }, [assessmentId, assessmentData.assessment_status, router]);

  return {
    isSaving,
    isCreating,
    handleSave,
    handleCancel,
    handleCreateAssessment
  };
}