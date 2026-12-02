'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  getAssessmentDetails,
  updateAssessment,
  addRandomQuestionsToAssessment,
  createAssessment
} from '@/lib/actions/assessment';
import { toast } from 'sonner';
import TestDetailsTab from './test-details';
import QuestionsTab from './questions-tabs';
import { Button } from '@/components/ui/button';
import { Loader2, PlusIcon, Save, X } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';

// Assessment status constants
export const ASSESSMENT_STATUS = [
  { id: 1, name: 'Expired' },
  { id: 2, name: 'Active' },
  { id: 3, name: 'Started' },
  { id: 8, name: 'Draft' }
];

interface CreateAssessmentFormProps {
  assessmentId: number;
  initialData: any;
  mode: 'create' | 'edit';
}

export default function CreateAssessmentForm({
  assessmentId,
  initialData,
  mode
}: CreateAssessmentFormProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('test-details');
  const [assessmentData, setAssessmentData] = useState(
    initialData?.assessment || {}
  );
  const [originalData, setOriginalData] = useState(
    initialData?.assessment || {}
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Validation function for date/time
  const validateDateTime = (data: Record<string, any>) => {
    const startTime = data.assessment_start_time;
    const endTime = data.assessment_end_time;

    // Validate if both dates exist
    if (startTime && endTime) {
      const startDate = new Date(startTime);
      const endDate = new Date(endTime);
      if (endDate <= startDate) {
        toast.error('End date must be after start date');
        return false;
      }
    }

    return true;
  };

  // Helper function to ensure proper ISO format with .000Z
  const formatToISO = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toISOString();
  };

  // Helper function to build update data with conditional end time
  const buildUpdateData = (data: Record<string, any>) => {
    const updateData: Record<string, any> = {
      assessment_id: Number(assessmentId),
      ...data
    };

    // Format datetime fields if they exist
    if (data.assessment_start_time) {
      updateData.assessment_start_time = formatToISO(
        data.assessment_start_time
      );
    }

    if (data.assessment_end_time) {
      updateData.assessment_end_time = formatToISO(data.assessment_end_time);
    }

    // If neither start nor end time are in data, include current start time
    if (
      !data.assessment_start_time &&
      !data.assessment_end_time &&
      originalData.assessment_start_time
    ) {
      updateData.assessment_start_time = formatToISO(
        originalData.assessment_start_time
      );
    }

    return updateData;
  };

  // Check if there are unsaved changes
  const checkForChanges = useCallback(() => {
    const hasChanges =
      JSON.stringify(assessmentData) !== JSON.stringify(originalData);
    setHasUnsavedChanges(hasChanges);
  }, [assessmentData, originalData]);

  // Effect to check for changes whenever assessmentData changes
  useEffect(() => {
    checkForChanges();
  }, [assessmentData, originalData, checkForChanges]);

  const handleFieldChange = (field: string, value: any) => {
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
    setAssessmentData((prev: any) => ({
      ...prev,
      [field]: newValue
    }));
  };

  const refreshAssessmentData = async () => {
    try {
      const refreshedData = await getAssessmentDetails(Number(assessmentId));
      if (refreshedData?.assessment) {
        setAssessmentData(refreshedData.assessment);
        setOriginalData(refreshedData.assessment);
        setHasUnsavedChanges(false);
      }
    } catch (error) {
      toast.error('Failed to refresh assessment data.');
    }
  };

  const handleSave = async () => {
    if (!hasUnsavedChanges) {
      toast.info('No changes to save');
      return;
    }

    // Validate date/time before saving
    if (!validateDateTime(assessmentData)) {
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
          assessment_id: Number(assessmentId),
          auto_select_question: changedFields.auto_select_question
        };
        await addRandomQuestionsToAssessment(autoSelectData);

        // Remove auto_select_question from changed fields
        const { ...otherChanges } = changedFields;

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

      // Update original data to current data after successful save
      setOriginalData({ ...assessmentData });
      setHasUnsavedChanges(false);

      // Optionally refresh data from server to ensure consistency
      await refreshAssessmentData();
    } catch (error) {
      toast.error('Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (!hasUnsavedChanges) {
      return;
    }

    // Revert changes by resetting to original data
    setAssessmentData({ ...originalData });
    setHasUnsavedChanges(false);
    toast.info('Changes cancelled');
  };

  const handleCreateAssessment = async () => {
    setIsCreating(true);
    const now = new Date();
    const startTime = assessmentData.assessment_start_time
      ? new Date(assessmentData.assessment_start_time)
      : null;

    // Check that start time is valid and NOT in the past
    if (startTime && startTime < now) {
      toast.error('Assessment start time must be in the future');
      setIsCreating(false);
      return;
    }
    try {
      const updateData: Record<string, any> = {
        assessment_id: Number(assessmentId),
        assessment_status: 2
      };

      await createAssessment(updateData);
      toast.success('Assessment created successfully!');
      router.push('/dashboard/assessments');
    } catch (error) {
      toast.error('Failed to create assessment. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Tabs
      value={activeTab}
      onValueChange={setActiveTab}
      className='mb-8 w-full'
    >
      <div className='flex justify-between'>
        <div className='flex items-start gap-4'>
          <TabsList className='mb-8 grid w-full max-w-md grid-cols-2'>
            <TabsTrigger value='test-details' className='text-sm font-medium'>
              Test Details
            </TabsTrigger>
            <TabsTrigger value='questions' className='text-sm font-medium'>
              Add Questions
            </TabsTrigger>
          </TabsList>
        </div>

        <div className='flex gap-2'>
          {/* Save/Cancel buttons - only show on test-details tab and when in edit mode */}
          {activeTab === 'test-details' && (
            <>
              <Button
                variant='outline'
                onClick={handleCancel}
                disabled={!hasUnsavedChanges || isSaving}
                size='sm'
              >
                <X className='mr-2 h-4 w-4' />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={!hasUnsavedChanges || isSaving}
                size='sm'
              >
                {isSaving ? (
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                ) : (
                  <Save className='mr-2 h-4 w-4' />
                )}
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
            </>
          )}

          {activeTab === 'questions' && (
            <>
              <LocaleLink href={'/dashboard/assessments/create-question'}>
                <Button variant={'outline'}>
                  <PlusIcon className='h-4 w-4' />
                  Create Question
                </Button>
              </LocaleLink>
              {mode === 'create' && (
                <Button onClick={handleCreateAssessment} disabled={isCreating}>
                  {isCreating && (
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  )}
                  {isCreating ? 'Creating...' : 'Create Assessment'}
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      <TabsContent value='test-details' className='mt-0'>
        <TestDetailsTab
          assessmentData={assessmentData}
          onFieldChange={handleFieldChange}
          isLoading={isSaving}
          mode='create'
        />
      </TabsContent>

      <TabsContent value='questions' className='mt-0'>
        <QuestionsTab
          assessmentId={Number(assessmentId)}
          assessmentType={assessmentData.assessment_type}
          refreshAssessmentData={refreshAssessmentData}
        />
      </TabsContent>
    </Tabs>
  );
}
