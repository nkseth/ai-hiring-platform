'use client';

import * as React from 'react';
import { Zap, ArrowRight, Check, Loader2, Download } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogLargeContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  createBulkAction,
  previewBulkAction
} from '@/lib/actions/bulk-operations';
import type { PreviewCandidate } from '@/lib/actions/bulk-operations';
import { ACTION_FILTER_FIELDS } from './constants';
import type {
  BulkActionType,
  FilterCriteria,
  ActionConfig,
  AdvanceStageConfig,
  SendNotificationConfig,
  ArchiveCandidatesConfig,
  ScheduleScreeningCallConfig,
  CancelScreeningCallConfig,
  RescheduleScreeningCallConfig,
  AddToAssessmentConfig
} from './types';
import { BULK_ACTION_OPTIONS } from './types';
import { HiringStageType } from '@/types/hiring-flow';
import { ActionStep, FilterStep, PreviewStep, ConfigStep } from './steps';

interface BulkOperationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobId: number;
}

type Step = 'action' | 'filter' | 'preview' | 'config';

export function BulkOperationDialog({
  open,
  onOpenChange,
  jobId
}: BulkOperationDialogProps) {
  const { data: session } = useSession();
  const [step, setStep] = React.useState<Step>('action');
  const [selectedAction, setSelectedAction] =
    React.useState<BulkActionType | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [isPreviewing, setIsPreviewing] = React.useState(false);
  const [previewCount, setPreviewCount] = React.useState<number | null>(null);

  // Preview candidates state
  const [previewCandidates, setPreviewCandidates] = React.useState<
    PreviewCandidate[]
  >([]);
  const [selectedCandidateIds, setSelectedCandidateIds] = React.useState<
    Set<number>
  >(new Set());
  const [showPreviewPanel, setShowPreviewPanel] = React.useState(false);

  // Filter criteria
  const [filterCriteria, setFilterCriteria] = React.useState<FilterCriteria>({
    currentStage: HiringStageType.SOURCING,
    stageStatus: 'IN_PROGRESS',
    stageScoreMin: 0
  });

  // Action configs
  const [advanceConfig, setAdvanceConfig] = React.useState<AdvanceStageConfig>({
    skip: true,
    feedbackNotes: '',
    stageScore: undefined
  });
  const [notificationConfig, setNotificationConfig] =
    React.useState<SendNotificationConfig>({
      subject: '',
      body: ''
    });
  const [archiveConfig, setArchiveConfig] =
    React.useState<ArchiveCandidatesConfig>({
      reason: ''
    });
  const [screeningCallConfig, setScreeningCallConfig] =
    React.useState<ScheduleScreeningCallConfig>({
      priority: 2,
      forceImmediate: false
    });
  const [cancelScreeningConfig, setCancelScreeningConfig] =
    React.useState<CancelScreeningCallConfig>({
      reason: ''
    });
  const [rescheduleScreeningConfig, setRescheduleScreeningConfig] =
    React.useState<RescheduleScreeningCallConfig>({
      scheduledDateTime: '',
      urgencyLevel: 'medium',
      reason: ''
    });
  const [assessmentConfig, setAssessmentConfig] =
    React.useState<AddToAssessmentConfig>({
      useJobAssessment: true,
      sendInvitation: true
    });

  // Reset state when dialog opens
  React.useEffect(() => {
    if (open) {
      setStep('action');
      setSelectedAction(null);
      setFilterCriteria({
        currentStage: HiringStageType.SOURCING,
        stageStatus: 'IN_PROGRESS',
        stageScoreMin: 0
      });
      setAdvanceConfig({ skip: true, feedbackNotes: '', stageScore: undefined });
      setNotificationConfig({ subject: '', body: '' });
      setArchiveConfig({ reason: '' });
      setScreeningCallConfig({
        priority: 2,
        forceImmediate: false
      });
      setCancelScreeningConfig({ reason: '' });
      setRescheduleScreeningConfig({
        scheduledDateTime: '',
        urgencyLevel: 'medium',
        reason: ''
      });
      setAssessmentConfig({ useJobAssessment: true, sendInvitation: true });
      setPreviewCount(null);
      setPreviewCandidates([]);
      setSelectedCandidateIds(new Set());
      setShowPreviewPanel(false);
      setIsSubmitting(false);
      setIsExporting(false);
      setIsPreviewing(false);
    }
  }, [open]);

  // Check if the selected action requires no filters (auto-skip filter step)
  const isNoFilterAction = React.useMemo(() => {
    if (!selectedAction) return false;
    const fields = ACTION_FILTER_FIELDS[selectedAction];
    return fields.length === 0;
  }, [selectedAction]);

  // Export action skips the config step entirely
  const isExportAction = selectedAction === 'EXPORT_DATA';

  const hasFilters = React.useMemo(() => {
    if (!selectedAction) return false;
    // Cancel/Reschedule screening don't need filters
    if (isNoFilterAction) return true;
    // Export can proceed without filters (exports all candidates)
    if (isExportAction) return true;
    // Score-based actions (SCHEDULE_SCREENING_CALL, ADD_TO_ASSESSMENT) can proceed with or without score
    const scoreBasedActions = ['SCHEDULE_SCREENING_CALL', 'ADD_TO_ASSESSMENT'];
    if (scoreBasedActions.includes(selectedAction)) return true;
    const fields = ACTION_FILTER_FIELDS[selectedAction];
    for (const field of fields) {
      switch (field) {
        case 'stage':
          if (filterCriteria.currentStage || filterCriteria.stageStatus)
            return true;
          break;
        case 'minScore':
          if (filterCriteria.stageScoreMin && filterCriteria.stageScoreMin > 0)
            return true;
          break;
      }
    }
    return false;
  }, [selectedAction, filterCriteria, isNoFilterAction, isExportAction]);

  // Preview candidates with detailed info
  const handlePreview = React.useCallback(async () => {
    if (!hasFilters && !selectedAction) {
      setPreviewCount(null);
      setPreviewCandidates([]);
      return;
    }

    setIsPreviewing(true);
    try {
      // For actions that use score filter from previous stage, pass minScore via actionConfig
      // instead of filterCriteria (SCHEDULE_SCREENING_CALL, ADD_TO_ASSESSMENT)
      const scoreBasedActions = ['SCHEDULE_SCREENING_CALL', 'ADD_TO_ASSESSMENT'];
      const isScoreBasedAction = selectedAction && scoreBasedActions.includes(selectedAction);
      
      const previewFilterCriteria = isScoreBasedAction ? {} : filterCriteria;
      const previewActionConfig: ActionConfig | undefined = isScoreBasedAction
        ? ({
            minScore: filterCriteria.stageScoreMin
          } as ScheduleScreeningCallConfig)
        : undefined;

      const result = await previewBulkAction(
        jobId,
        previewFilterCriteria,
        selectedAction || undefined,
        undefined,
        previewActionConfig
      );
      if (result.success && result.data) {
        const count =
          result.data.candidateCount ??
          result.data.totalCount ??
          result.data.candidates?.length ??
          0;
        setPreviewCount(count);

        if (result.data.candidates) {
          setPreviewCandidates(result.data.candidates);
          // Pre-select all candidates (all are now eligible from backend)
          const candidateIds = result.data.candidates
            .map((c: any) => c.id);
          setSelectedCandidateIds(new Set(candidateIds));
        }
      }
    } catch {
      setPreviewCount(null);
      setPreviewCandidates([]);
    } finally {
      setIsPreviewing(false);
    }
  }, [jobId, filterCriteria, hasFilters, selectedAction]);

  // Toggle candidate selection
  const toggleCandidateSelection = (candidateId: number) => {
    setSelectedCandidateIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(candidateId)) {
        newSet.delete(candidateId);
      } else {
        newSet.add(candidateId);
      }
      return newSet;
    });
  };

  // Select/Deselect all candidates
  const toggleSelectAll = () => {
    const allSelected = previewCandidates.every((c) =>
      selectedCandidateIds.has(c.id)
    );

    if (allSelected) {
      setSelectedCandidateIds(new Set());
    } else {
      setSelectedCandidateIds(new Set(previewCandidates.map((c) => c.id)));
    }
  };

  const getActionConfig = (): ActionConfig => {
    switch (selectedAction) {
      case 'ADVANCE_STAGE':
        return advanceConfig;
      case 'SEND_NOTIFICATION':
        return notificationConfig;
      case 'SCHEDULE_SCREENING_CALL':
        return {
          ...screeningCallConfig,
          minScore: filterCriteria.stageScoreMin
        };
      case 'CANCEL_SCREENING_CALL':
        return cancelScreeningConfig;
      case 'RESCHEDULE_SCREENING_CALL':
        return rescheduleScreeningConfig;
      case 'ADD_TO_ASSESSMENT':
        return {
          ...assessmentConfig,
          minScore: filterCriteria.stageScoreMin
        };
      case 'ARCHIVE_CANDIDATES':
        return archiveConfig;
      default:
        return {};
    }
  };

  const isConfigValid = (): boolean => {
    if (!selectedAction) return false;

    switch (selectedAction) {
      case 'SEND_NOTIFICATION':
        return !!notificationConfig.subject && !!notificationConfig.body;
      case 'RESCHEDULE_SCREENING_CALL':
        return !!rescheduleScreeningConfig.scheduledDateTime;
      default:
        return true;
    }
  };

  // Direct export via fetch + blob using the export URL from bulk-operations.ts
  const handleExport = async () => {
    if (!session?.accessToken) return;

    setIsExporting(true);
    try {
      const apiBaseUrl =
        process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
      const params = new URLSearchParams({ jobId: String(jobId) });

      if (selectedCandidateIds.size > 0) {
        params.set('candidateIds', Array.from(selectedCandidateIds).join(','));
      }

      if (hasFilters && !isNoFilterAction) {
        if (filterCriteria.currentStage)
          params.set('currentStage', filterCriteria.currentStage);
        if (filterCriteria.stageStatus)
          params.set('stageStatus', filterCriteria.stageStatus);
        if (filterCriteria.stageScoreMin)
          params.set('stageScoreMin', String(filterCriteria.stageScoreMin));
        if (filterCriteria.stageScoreMax)
          params.set('stageScoreMax', String(filterCriteria.stageScoreMax));
        if (filterCriteria.appliedAfter)
          params.set('appliedAfter', filterCriteria.appliedAfter);
        if (filterCriteria.appliedBefore)
          params.set('appliedBefore', filterCriteria.appliedBefore);
      }

      const currentOrgId = (session.user as any)?.currentOrganizationId;
      if (currentOrgId) params.set('currentOrgId', String(currentOrgId));

      const response = await fetch(
        `${apiBaseUrl}/bulk-actions/export?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${session.accessToken}`
          }
        }
      );

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download =
        response.headers
          .get('Content-Disposition')
          ?.split('filename=')[1]
          ?.replace(/"/g, '') || 'candidates-export.csv';
      a.click();
      URL.revokeObjectURL(blobUrl);

      onOpenChange(false);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedAction) return;
    // Export is handled by handleExport, not the regular submit flow
    if (selectedAction === 'EXPORT_DATA') {
      return handleExport();
    }
    if (selectedCandidateIds.size === 0 && !hasFilters) return;

    setIsSubmitting(true);
    try {
      const actionLabel = BULK_ACTION_OPTIONS.find(
        (a) => a.value === selectedAction
      )?.label;
      const result = await createBulkAction({
        name: `Bulk ${actionLabel}`,
        jobId,
        actionType: selectedAction,
        candidateIds:
          selectedCandidateIds.size > 0
            ? Array.from(selectedCandidateIds)
            : undefined,
        filterCriteria:
          hasFilters && !isNoFilterAction ? filterCriteria : undefined,
        actionConfig: getActionConfig()
      });

      if (result.success) {
        onOpenChange(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (step === 'action' && selectedAction) {
      // For actions with no filters, skip the filter step and go straight to preview
      if (isNoFilterAction) {
        await handlePreview();
        setStep('preview');
      } else {
        setStep('filter');
      }
    } else if (step === 'filter' && hasFilters) {
      await handlePreview();
      setStep('preview');
    } else if (step === 'preview' && selectedCandidateIds.size > 0) {
      // Export skips config — handled via Download button in preview footer
      if (isExportAction) return;
      setStep('config');
    }
  };

  const handleBack = () => {
    if (step === 'config') {
      setStep('preview');
    } else if (step === 'preview') {
      if (isNoFilterAction) {
        setStep('action');
      } else {
        setStep('filter');
      }
    } else if (step === 'filter') {
      setStep('action');
    }
  };

  // Determine which steps to show in progress bar
  const visibleSteps: Step[] = React.useMemo(() => {
    if (isExportAction) {
      if (isNoFilterAction) {
        return ['action', 'preview'];
      }
      return ['action', 'filter', 'preview'];
    }
    if (isNoFilterAction) {
      return ['action', 'preview', 'config'];
    }
    return ['action', 'filter', 'preview', 'config'];
  }, [isNoFilterAction, isExportAction]);

  const stepLabels: Record<string, string> = {
    action: 'Action',
    filter: 'Filter',
    preview: 'Preview',
    config: 'Configure'
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal>
      <DialogLargeContent
        className={cn(
          'flex flex-col gap-0 p-0 transition-all duration-300',
          'fixed top-[50%] left-[50%] right-auto bottom-auto -translate-x-[50%] -translate-y-[50%] h-[90vh] max-h-[90vh] w-full',
          showPreviewPanel ? 'sm:max-w-4xl' : 'sm:max-w-xl'
        )}
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        {/* Header */}
        <DialogHeader className='shrink-0 border-b px-6 py-5'>
          <div className='flex items-center gap-3'>
            <div className='bg-primary/10 flex h-10 w-10 items-center justify-center rounded-xl'>
              <Zap className='text-primary h-5 w-5' />
            </div>
            <div>
              <DialogTitle className='text-lg font-semibold'>
                Bulk Operations
              </DialogTitle>
              <DialogDescription className='text-muted-foreground text-sm'>
                Apply actions to multiple candidates at once
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Progress Steps */}
        <div className='bg-muted/30 border-b px-6 py-4'>
          <div className='flex items-center gap-2'>
            {visibleSteps.map((s, i) => {
              const currentIndex = visibleSteps.indexOf(step);
              const stepIndex = i;
              const isCompleted = currentIndex > stepIndex;
              const isCurrent = step === s;

              return (
                <React.Fragment key={s}>
                  <div
                    className={cn(
                      'flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                      isCurrent
                        ? 'bg-primary text-primary-foreground'
                        : isCompleted
                          ? 'bg-primary/20 text-primary'
                          : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {isCompleted ? (
                      <Check className='h-3 w-3' />
                    ) : (
                      <span>{i + 1}</span>
                    )}
                    <span className='hidden sm:inline'>{stepLabels[s]}</span>
                  </div>
                  {i < visibleSteps.length - 1 && (
                    <div className='bg-border h-px flex-1' />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className='flex-1 overflow-y-auto p-6'>
          {step === 'action' && (
            <ActionStep
              selectedAction={selectedAction}
              onSelectAction={setSelectedAction}
            />
          )}

          {step === 'filter' && (
            <FilterStep
              selectedAction={selectedAction}
              filterCriteria={filterCriteria}
              onFilterChange={setFilterCriteria}
              previewCount={previewCount}
            />
          )}

          {step === 'preview' && (
            <PreviewStep
              selectedAction={selectedAction}
              previewCandidates={previewCandidates}
              selectedCandidateIds={selectedCandidateIds}
              isPreviewing={isPreviewing}
              onToggleCandidate={toggleCandidateSelection}
              onToggleSelectAll={toggleSelectAll}
              onGoToFilter={() =>
                setStep(isNoFilterAction ? 'action' : 'filter')
              }
            />
          )}

          {step === 'config' && selectedAction && (
            <ConfigStep
              selectedAction={selectedAction}
              selectedCount={selectedCandidateIds.size}
              advanceConfig={advanceConfig}
              onAdvanceConfigChange={setAdvanceConfig}
              notificationConfig={notificationConfig}
              onNotificationConfigChange={setNotificationConfig}
              screeningCallConfig={screeningCallConfig}
              onScreeningCallConfigChange={setScreeningCallConfig}
              cancelScreeningConfig={cancelScreeningConfig}
              onCancelScreeningConfigChange={setCancelScreeningConfig}
              rescheduleScreeningConfig={rescheduleScreeningConfig}
              onRescheduleScreeningConfigChange={setRescheduleScreeningConfig}
              assessmentConfig={assessmentConfig}
              onAssessmentConfigChange={setAssessmentConfig}
              archiveConfig={archiveConfig}
              onArchiveConfigChange={setArchiveConfig}
            />
          )}
        </div>

        {/* Footer */}
        <DialogFooter className='shrink-0 flex-row items-center justify-between gap-3 border-t px-6 py-4'>
          <Button
            variant='ghost'
            onClick={step === 'action' ? () => onOpenChange(false) : handleBack}
            type='button'
            size='sm'
          >
            {step === 'action' ? 'Cancel' : 'Back'}
          </Button>
          <div className='flex gap-2'>
            {/* Export action: show Download CSV button on the preview step */}
            {isExportAction && step === 'preview' ? (
              <Button
                size='sm'
                onClick={handleExport}
                type='button'
                disabled={isExporting || selectedCandidateIds.size === 0}
                className='bg-purple-600 text-white hover:bg-purple-700'
              >
                {isExporting ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className='mr-2 h-4 w-4' />
                    Download CSV
                    <Badge
                      variant='secondary'
                      className='bg-primary-foreground/20 text-primary-foreground ml-2 h-5 px-1.5'
                    >
                      {selectedCandidateIds.size}
                    </Badge>
                  </>
                )}
              </Button>
            ) : step !== 'config' ? (
              <Button
                size='sm'
                onClick={handleNext}
                type='button'
                disabled={
                  (step === 'action' && !selectedAction) ||
                  (step === 'filter' && !hasFilters) ||
                  (step === 'preview' && selectedCandidateIds.size === 0) ||
                  isPreviewing
                }
              >
                {isPreviewing ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Loading...
                  </>
                ) : (
                  <>
                    {step === 'filter' ||
                      (step === 'action' && isNoFilterAction)
                      ? 'Preview Candidates'
                      : 'Continue'}
                    <ArrowRight className='ml-2 h-4 w-4' />
                  </>
                )}
              </Button>
            ) : (
              <Button
                size='sm'
                onClick={handleSubmit}
                type='button'
                disabled={
                  !isConfigValid() ||
                  isSubmitting ||
                  selectedCandidateIds.size === 0
                }
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Processing...
                  </>
                ) : (
                  <>
                    Apply Action
                    <Badge
                      variant='secondary'
                      className='bg-primary-foreground/20 text-primary-foreground ml-2 h-5 px-1.5'
                    >
                      {selectedCandidateIds.size}
                    </Badge>
                  </>
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogLargeContent>
    </Dialog>
  );
}
