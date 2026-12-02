'use client';

import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Loader2, Save, CheckCircle } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

interface StepNavigationProps {
  currentStep: number;
  totalSteps: number;
  onPrevious: () => void;
  onNext: () => void;
  onSave?: () => void;
  onComplete?: () => void;
  canGoNext: boolean;
  canComplete?: boolean;
  canGoPrevious: boolean;
  isLoading: boolean;
  hasUnsavedChanges: boolean;
  mode: 'create' | 'edit';
  className?: string;
  currentStepId?: string;
  onSaveAndNext?: () => Promise<void>; // Add this for save and next functionality
}

export const StepNavigation = memo(function StepNavigation({
  currentStep,
  totalSteps,
  onPrevious,
  onNext,
  onSave,
  onComplete,
  canGoNext,
  canComplete = true,
  canGoPrevious,
  isLoading,
  hasUnsavedChanges,
  mode,
  className,
  currentStepId,
  onSaveAndNext
}: StepNavigationProps) {
  const { t } = useTranslation();
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === totalSteps;
  const isTestDetailsStep = currentStepId === 'test-details';

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 w-full ${className || ''}`}>
      {/* Previous Button */}
      <div className="flex-shrink-0">
        {!isFirstStep && (
          <Button
            variant="outline"
            onClick={onPrevious}
            disabled={!canGoPrevious || isLoading}
            className="gap-2 transition-all duration-200 w-full sm:w-auto"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{t('assessments.creation.actions.previous')}</span>
          </Button>
        )}
      </div>

      {/* Middle Section - Save Button (for steps other than test-details) */}
      <div className="flex gap-2 flex-shrink-0">
        {!isTestDetailsStep && hasUnsavedChanges && (
          <Button
            variant="outline"
            onClick={onSave}
            disabled={isLoading}
            size="sm"
            className="gap-2 transition-all duration-200"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {isLoading ? t('assessments.creation.actions.saving') : t('assessments.creation.actions.save')}
            </span>
          </Button>
        )}
      </div>

      {/* Next/Complete Button */}
      <div className="flex-shrink-0">
        {isLastStep ? (
          // Complete/Create Assessment Button
          <Button
            onClick={onComplete}
            disabled={!canComplete || isLoading}
            className="gap-2 transition-all duration-200 w-full sm:w-auto"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {isLoading 
                ? t('assessments.creation.actions.creating')
                : mode === 'create' 
                  ? t('assessments.creation.actions.createAssessment')
                  : t('assessments.creation.actions.complete')
              }
            </span>
            <span className="sm:hidden">
              {isLoading ? t('assessments.creation.actions.creating') : t('assessments.creation.actions.createAssessment')}
            </span>
          </Button>
        ) : (
          // Next Step Button
          <Button
            onClick={isTestDetailsStep && hasUnsavedChanges ? onSaveAndNext : onNext}
            disabled={!canGoNext || isLoading}
            className="gap-2 transition-all duration-200 w-full sm:w-auto"
          >
            <span className="hidden sm:inline">
              {isTestDetailsStep ? t('assessments.creation.actions.saveAndNext') : t('assessments.creation.actions.next')}
            </span>
            <span className="sm:hidden">
              {isTestDetailsStep ? t('assessments.creation.actions.saveAndNext') : t('assessments.creation.actions.next')}
            </span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
});

StepNavigation.displayName = 'StepNavigation';