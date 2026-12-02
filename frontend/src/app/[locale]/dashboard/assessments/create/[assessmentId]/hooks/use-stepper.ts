'use client';

import { useState, useCallback, useMemo } from 'react';

interface StepDefinition {
  id: string;
  title: string;
  description: string;
  requiredFields?: string[];
  validationFn?: (data: any) => { isValid: boolean; errors: string[] };
}

interface UseStepperProps {
  steps: StepDefinition[];
  initialStep?: string;
  assessmentData: any;
}

export function useStepper({ steps, initialStep, assessmentData }: UseStepperProps) {
  const [currentStepId, setCurrentStepId] = useState(initialStep || steps[0]?.id);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  const [stepErrors, setStepErrors] = useState<Record<string, string[]>>({});

  const currentStepIndex = useMemo(() => 
    steps.findIndex(step => step.id === currentStepId), 
    [steps, currentStepId]
  );

  const currentStep = useMemo(() => 
    steps[currentStepIndex], 
    [steps, currentStepIndex]
  );

  // Validate a specific step WITHOUT updating state (pure function)
  const validateStepPure = useCallback((stepId: string, data: any = assessmentData) => {
    const step = steps.find(s => s.id === stepId);
    if (!step) return { isValid: true, errors: [] };

    const errors: string[] = [];

    // Check required fields
    if (step.requiredFields) {
      step.requiredFields.forEach(field => {
        if (!data[field] || data[field] === '' || data[field] === null || data[field] === undefined) {
          const fieldName = field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          errors.push(`${fieldName} is required`);
        }
      });
    }

    // Run custom validation function
    if (step.validationFn) {
      const customValidation = step.validationFn(data);
      if (!customValidation.isValid) {
        errors.push(...customValidation.errors);
      }
    }

    return { isValid: errors.length === 0, errors };
  }, [steps, assessmentData]);

  // Validate a specific step AND update state
  const validateStep = useCallback((stepId: string, data: any = assessmentData) => {
    const result = validateStepPure(stepId, data);
    
    // Update step errors
    setStepErrors(prev => ({
      ...prev,
      [stepId]: result.errors
    }));

    return result;
  }, [validateStepPure, assessmentData]);

  // Validate current step
  const validateCurrentStep = useCallback(() => {
    return validateStep(currentStepId);
  }, [validateStep, currentStepId]);

  // Check if we can go to next step
  const canGoNext = useMemo(() => {
    const { isValid } = validateStepPure(currentStepId);
    return isValid && currentStepIndex < steps.length - 1;
  }, [validateStepPure, currentStepId, currentStepIndex, steps.length]);

  // Check if we can complete the assessment (for last step)
  const canComplete = useMemo(() => {
    const { isValid } = validateStepPure(currentStepId);
    return isValid;
  }, [validateStepPure, currentStepId]);

  // Check if we can go to previous step
  const canGoPrevious = useMemo(() => {
    return currentStepIndex > 0;
  }, [currentStepIndex]);

  // Navigate to next step
  const goNext = useCallback(() => {
    const validation = validateCurrentStep();
    if (validation.isValid && currentStepIndex < steps.length - 1) {
      setCompletedSteps(prev => {
        const newSet = new Set(prev);
        newSet.add(currentStepId);
        return newSet;
      });
      setCurrentStepId(steps[currentStepIndex + 1].id);
    }
  }, [validateCurrentStep, currentStepIndex, steps, currentStepId]);

  // Navigate to previous step
  const goPrevious = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepId(steps[currentStepIndex - 1].id);
    }
  }, [currentStepIndex, steps]);

  // Navigate to specific step (if allowed)
  const goToStep = useCallback((stepId: string) => {
    const targetIndex = steps.findIndex(step => step.id === stepId);
    if (targetIndex === -1) return;

    // Allow going back to any previous step
    if (targetIndex < currentStepIndex) {
      setCurrentStepId(stepId);
      return;
    }

    // Allow going forward only if all previous steps are valid
    let canAdvance = true;
    for (let i = currentStepIndex; i < targetIndex; i++) {
      const validation = validateStepPure(steps[i].id);
      if (!validation.isValid) {
        canAdvance = false;
        break;
      }
    }

    if (canAdvance) {
      // Mark intermediate steps as completed
      const newCompletedSteps = new Set(completedSteps);
      for (let i = currentStepIndex; i < targetIndex; i++) {
        newCompletedSteps.add(steps[i].id);
      }
      setCompletedSteps(newCompletedSteps);
      setCurrentStepId(stepId);
    }
  }, [steps, currentStepIndex, validateStepPure, completedSteps]);

  // Get step display data for UI components
  const stepDisplayData = useMemo(() => {
    return steps.map((step, index) => ({
      ...step,
      isCompleted: completedSteps.has(step.id),
      isActive: step.id === currentStepId,
      isClickable: index <= currentStepIndex || completedSteps.has(step.id),
      errors: stepErrors[step.id] || []
    }));
  }, [steps, completedSteps, currentStepId, currentStepIndex, stepErrors]);

  // Check if all steps are completed
  const isAllStepsCompleted = useMemo(() => {
    return steps.every(step => {
      const validation = validateStepPure(step.id);
      return validation.isValid;
    });
  }, [steps, validateStepPure]);

  return {
    currentStepId,
    currentStepIndex: currentStepIndex + 1, // 1-based for display
    currentStep,
    totalSteps: steps.length,
    stepDisplayData,
    canGoNext,
    canComplete,
    canGoPrevious,
    goNext,
    goPrevious,
    goToStep,
    validateCurrentStep,
    validateStep,
    isAllStepsCompleted,
    stepErrors: stepErrors[currentStepId] || []
  };
}