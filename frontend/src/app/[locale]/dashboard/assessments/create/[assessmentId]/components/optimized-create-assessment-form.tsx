'use client';

import { memo } from 'react';
import { Badge } from '@/components/ui/badge';
import { useAssessmentState } from '../hooks/use-assessment-state';

interface OptimizedCreateAssessmentFormProps {
  assessmentId: number;
  initialData: any;
  mode: 'create' | 'edit';
}

// Memoized status badge component to prevent unnecessary re-renders
const StatusBadge = memo(function StatusBadge({ statusId }: { statusId: number }) {
  const getStatusBadgeProps = (statusId: number) => {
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
  };

  const getStatusName = (statusId: number) => {
    const statuses = [
      { id: 1, name: 'Expired' },
      { id: 2, name: 'Active' },
      { id: 3, name: 'Started' },
      { id: 8, name: 'Draft' }
    ];
    const status = statuses.find((s) => s.id === statusId);
    return status ? status.name : 'Unknown';
  };

  const statusBadgeProps = getStatusBadgeProps(statusId);

  return (
    <Badge {...statusBadgeProps}>
      {getStatusName(statusId)}
    </Badge>
  );
});

// This is a simplified version that just exports the hook functions
// The actual form implementation is now in the AssessmentCreationContent component
export default function OptimizedCreateAssessmentForm({
  assessmentId,
  initialData,
  mode
}: OptimizedCreateAssessmentFormProps) {
  const { assessmentData } = useAssessmentState({ assessmentId, initialData });

  // This component now just renders the status if needed
  // The main form logic has been moved to AssessmentCreationContent
  return (
    <div className="optimized-assessment-form">
      {/* Status badge display */}
      {assessmentData.assessment_status && (
        <div className="mb-4">
          <StatusBadge statusId={assessmentData.assessment_status} />
        </div>
      )}
      
      {/* Note: The main form content is now handled by AssessmentCreationContent */}
      <div className="text-sm text-muted-foreground">
        Form content has been optimized and moved to modular components.
      </div>
    </div>
  );
}

// Export the original interface and constants for backward compatibility
export { ASSESSMENT_STATUS } from '../hooks/use-assessment-state';