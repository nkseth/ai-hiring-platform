'use client';

// Step validation definitions for assessment creation
export const ASSESSMENT_STEPS = [
  {
    id: 'test-details',
    title: 'Test Details',
    description: 'Configure assessment information',
    requiredFields: [], // Removed all required fields to allow flexible progression
    validationFn: () => {
      const errors: string[] = [];

      // Always allow progression - no blocking validation
      // Optional validation only shows warnings
      
      return {
        isValid: true, // Always allow progression
        errors
      };
    }
  },
  {
    id: 'questions',
    title: 'Add Questions',
    description: 'Select questions for your assessment',
    validationFn: (data: any) => {
      const errors: string[] = [];

      // This validation would typically check if questions are added
      // For now, we'll make it optional but could add requirements
      const hasQuestions = data.questions && data.questions.length > 0;
      
      if (!hasQuestions) {
        // This is a warning, not an error - allow proceeding but inform user
        errors.push('Consider adding questions to your assessment');
      }

      // For creation mode, we might want to require at least one question
      if (data.mode === 'create' && !hasQuestions) {
        // Uncomment to make questions required:
        // errors.push('At least one question is required to create an assessment');
      }

      return {
        isValid: true, // Allow proceeding even without questions for now
        errors: [] // Don't show warnings as errors
      };
    }
  }
];

// Helper function to get step by ID
export function getStepById(stepId: string) {
  return ASSESSMENT_STEPS.find(step => step.id === stepId);
}

// Helper function to get next step
export function getNextStep(currentStepId: string) {
  const currentIndex = ASSESSMENT_STEPS.findIndex(step => step.id === currentStepId);
  if (currentIndex >= 0 && currentIndex < ASSESSMENT_STEPS.length - 1) {
    return ASSESSMENT_STEPS[currentIndex + 1];
  }
  return null;
}

// Helper function to get previous step
export function getPreviousStep(currentStepId: string) {
  const currentIndex = ASSESSMENT_STEPS.findIndex(step => step.id === currentStepId);
  if (currentIndex > 0) {
    return ASSESSMENT_STEPS[currentIndex - 1];
  }
  return null;
}