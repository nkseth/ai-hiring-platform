'use client';

import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/components/providers/i18n-provider';
import Link from 'next/link';
import { AssessmentHeader } from './assessment-header';
import { StepIndicator } from './step-indicator';
import { StepNavigation } from './step-navigation';
import { useAssessmentState } from '../hooks/use-assessment-state';
import { useAssessmentActions } from '../hooks/use-assessment-actions';
import { useStepper } from '../hooks/use-stepper';
import { ASSESSMENT_STEPS } from '../config/assessment-steps';
import TestDetailsTab from '@/features/(assessments)/assessment/components/create/test-details';
import QuestionsTab from '@/features/(assessments)/assessment/components/create/questions-tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

interface AssessmentCreationContentProps {
  assessmentId: number;
  initialData: any;
  mode?: 'create' | 'edit';
}

export function AssessmentCreationContent({
  assessmentId,
  initialData,
  mode
}: AssessmentCreationContentProps) {
  const { t } = useTranslation();
  
  // Determine mode based on assessment status if not provided
  const assessmentStatus = initialData?.assessment?.assessment_status;
  const determinedMode: 'create' | 'edit' = mode || (assessmentStatus === 8 ? 'create' : 'edit'); // Status 8 = Draft
  
  // Check if editing is allowed - only for Active (2) and Draft (8) status
  const canEdit = assessmentStatus === 2 || assessmentStatus === 8;

  // Always call hooks in the same order
  const {
    assessmentData,
    originalData,
    hasUnsavedChanges,
    handleFieldChange,
    refreshAssessmentData,
    resetChanges,
    markAsSaved
  } = useAssessmentState({ assessmentId, initialData });

  const {
    isSaving,
    isCreating,
    handleSave,
    handleCreateAssessment
  } = useAssessmentActions({
    assessmentId,
    assessmentData,
    originalData,
    hasUnsavedChanges,
    markAsSaved,
    resetChanges,
    refreshAssessmentData
  });

  // Use stepper hook for step management
  const {
    currentStepId,
    currentStepIndex,
    totalSteps,
    stepDisplayData,
    canGoNext,
    canComplete,
    canGoPrevious,
    goNext,
    goPrevious,
    goToStep,
    stepErrors
  } = useStepper({
    steps: ASSESSMENT_STEPS,
    initialStep: 'test-details',
    assessmentData: { ...assessmentData, mode: determinedMode }
  });

  // Combined save and next function for test details step
  const handleSaveAndNext = async () => {
    if (currentStepId === 'test-details' && hasUnsavedChanges) {
      await handleSave();
      // Only go to next step if save was successful
      goNext();
    } else {
      goNext();
    }
  };

  // Early return for non-editable assessments (after hooks)
  if (!canEdit && determinedMode === 'edit') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center h-[calc(100vh-4rem)]">
        <div className="text-center space-y-4">
          <div className="text-2xl font-semibold text-muted-foreground">
            {t('assessments.creation.cannotEdit')}
          </div>
          <div className="text-muted-foreground">
            {t('assessments.creation.cannotEditDescription')}
          </div>
          <Button asChild>
            <Link href="/dashboard/assessments">
              {t('assessments.creation.backToAssessments')}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // Render current step content
  const renderStepContent = () => {
    switch (currentStepId) {
      case 'test-details':
        return (
          <TestDetailsTab
            assessmentData={assessmentData}
            onFieldChange={handleFieldChange}
            isLoading={isSaving}
            mode={determinedMode}
          />
        );
      case 'questions':
        return (
          <QuestionsTab
            assessmentId={assessmentId}
            assessmentType={assessmentData.assessment_type}
            refreshAssessmentData={refreshAssessmentData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-1 flex-col h-[calc(100vh-4rem)]">
      {/* Fixed Header Section - with constrained height */}
      <div className="flex-shrink-0 max-h-[40vh] overflow-hidden">
        <AssessmentHeader />
        <Separator />
        
        {/* Step Indicator */}
        <div className="py-2">
          <StepIndicator
            steps={stepDisplayData}
            currentStep={currentStepId}
            onStepClick={goToStep}
          />
        </div>

        {/* Step Validation Errors */}
        {stepErrors.length > 0 && (
          <Alert variant="destructive" className="mb-2 mx-1">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                {stepErrors.map((error, index) => (
                  <div key={index} className="text-sm">{error}</div>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Scrollable Content Area - takes remaining space with better spacing */}
      <div className="flex-1 overflow-y-auto min-h-0 py-4 px-2 scroll-smooth">
        <div className="space-y-6 pb-6">
          {renderStepContent()}
        </div>
      </div>

      {/* Fixed Navigation Footer - with proper bottom spacing */}
      <div className="flex-shrink-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="p-6 pb-8">
          <StepNavigation
            currentStep={currentStepIndex}
            totalSteps={totalSteps}
            onPrevious={goPrevious}
            onNext={goNext}
            onSave={handleSave}
            onComplete={handleCreateAssessment}
            canGoNext={canGoNext}
            canComplete={canComplete}
            canGoPrevious={canGoPrevious}
            isLoading={isSaving || isCreating}
            hasUnsavedChanges={hasUnsavedChanges}
            mode={determinedMode}
            className="max-w-none"
            currentStepId={currentStepId}
            onSaveAndNext={handleSaveAndNext}
          />
        </div>
      </div>
    </div>
  );
}