'use client';

import * as React from 'react';
import { RotateCcw, SlidersHorizontal, Layers, MessageSquareText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogDescription
} from '@/components/ui/dialog';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  GlobalFilters,
  type GlobalFiltersState
} from './filters/global-filters';
import {
  StageFilters,
  type StageFiltersState
} from './filters/stage-filters';
import {
  PreScreeningFilters,
  type PreScreeningFiltersState
} from './filters/questionnaire-filters';
import type { Column } from '@tanstack/react-table';
import type { PostDataTableFilters } from '@/hooks/use-post-data-table';

interface CandidateFilterDialogProps<TData> {
  columns?: Column<TData, unknown>[];
  filters: PostDataTableFilters;
  onFiltersChange: (filters: PostDataTableFilters) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  onResetAll?: () => void;
  jobId?: string;
}

export function CandidateFilterDialog<TData>({
  filters,
  onFiltersChange,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
  onResetAll,
  jobId
}: CandidateFilterDialogProps<TData>) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;

  const [localFilters, setLocalFilters] = React.useState<PostDataTableFilters>(filters);

  // Sync local state with props when dialog opens
  React.useEffect(() => {
    if (open) {
      setLocalFilters(filters);
    }
  }, [open, filters]);

  const handleApply = () => {
    // Apply all filters - clean up undefined/null/empty values
    const cleanedFilters: PostDataTableFilters = {
      page: localFilters.page || 1,
      pageSize: localFilters.pageSize || 10,
      sortBy: localFilters.sortBy,
      sortOrder: localFilters.sortOrder,
      stageFilters: localFilters.stageFilters || [],
      questionnaireFilters: localFilters.questionnaireFilters || []
    };

    // Add global filters if they have values
    if (localFilters.riskStatus) {
      cleanedFilters.riskStatus = localFilters.riskStatus;
    }
    if (localFilters.overallScore !== undefined && localFilters.overallScore !== null) {
      cleanedFilters.overallScore = localFilters.overallScore;
    }
    if (localFilters.appliedDateFrom) {
      cleanedFilters.appliedDateFrom = localFilters.appliedDateFrom;
    }
    if (localFilters.appliedDateTo) {
      cleanedFilters.appliedDateTo = localFilters.appliedDateTo;
    }

    onFiltersChange(cleanedFilters);

    // Close dialog
    setOpen(false);
  };

  const handleCancel = () => {
    // Discard changes and close
    setOpen(false);
  };

  const handleReset = () => {
    // Reset local state
    const resetFilters: PostDataTableFilters = {
      page: 1,
      pageSize: localFilters.pageSize || 10,
      sortBy: localFilters.sortBy,
      sortOrder: localFilters.sortOrder,
      stageFilters: [],
      questionnaireFilters: []
    };
    setLocalFilters(resetFilters);
    
    // Apply reset immediately to sync with toolbar
    onFiltersChange(resetFilters);
    // Also call toolbar reset if provided
    if (onResetAll) {
      onResetAll();
    }
  };

  const handleGlobalFiltersChange = (globalFilters: GlobalFiltersState) => {
    setLocalFilters((prev) => ({
      ...prev,
      ...globalFilters
    }));
  };

  const handleStageFiltersChange = (stageFilters: StageFiltersState) => {
    setLocalFilters((prev) => ({
      ...prev,
      ...stageFilters
    }));
  };

  const handleQuestionnaireFiltersChange = (questionnaireFilters: PreScreeningFiltersState) => {
    setLocalFilters((prev) => ({
      ...prev,
      ...questionnaireFilters
    }));
  };

  // Count active filters
  const globalFiltersCount =
    (localFilters.riskStatus ? 1 : 0) +
    (localFilters.overallScore !== undefined && localFilters.overallScore !== null ? 1 : 0) +
    (localFilters.appliedDateFrom || localFilters.appliedDateTo ? 1 : 0);

  const stageFiltersCount = localFilters.stageFilters?.length || 0;
  const questionnaireFiltersCount = localFilters.questionnaireFilters?.length || 0;
  const activeFiltersCount = globalFiltersCount + stageFiltersCount + questionnaireFiltersCount;

  return (
    <Dialog open={open} onOpenChange={setOpen} modal>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        className="max-w-[95vw] lg:max-w-4xl flex flex-col max-h-[90vh] p-0 gap-0"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        {/* Header */}
        <DialogHeader className="px-4 sm:px-6 py-4 sm:py-5 border-b">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-base sm:text-lg font-semibold">Filter Candidates</DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                Narrow down results using the filters below
              </DialogDescription>
            </div>
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="h-6 px-2.5 shrink-0">
                {activeFiltersCount} active
              </Badge>
            )}
          </div>
        </DialogHeader>

        {/* Scrollable Content */}
        <ScrollArea className="flex-1 max-h-[calc(90vh-140px)] sm:max-h-[calc(90vh-160px)]">
          <div className="p-4 sm:p-6 space-y-6 sm:space-y-8">
            {/* General Filters Section */}
            <section>
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">General</h3>
                {globalFiltersCount > 0 && (
                  <Badge variant="outline" className="h-5 px-1.5 text-xs font-normal">
                    {globalFiltersCount}
                  </Badge>
                )}
              </div>
              <GlobalFilters
                filters={{
                  riskStatus: localFilters.riskStatus,
                  overallScore: localFilters.overallScore,
                  appliedDateFrom: localFilters.appliedDateFrom,
                  appliedDateTo: localFilters.appliedDateTo
                }}
                onFiltersChange={handleGlobalFiltersChange}
              />
            </section>

            <div className="h-px bg-border" />

            {/* Stage and Questionnaire Filters Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              {/* Stage Filters Section */}
              <section>
                <div className="flex items-center gap-2 mb-3 sm:mb-4">
                  <Layers className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">Stages</h3>
                  {stageFiltersCount > 0 && (
                    <Badge variant="outline" className="h-5 px-1.5 text-xs font-normal">
                      {stageFiltersCount}
                    </Badge>
                  )}
                </div>
                <StageFilters
                  filters={{
                    stageFilters: localFilters.stageFilters || []
                  }}
                  onFiltersChange={handleStageFiltersChange}
                />
              </section>

              {/* Pre Screening Filters Section */}
              {jobId && (
                <section>
                  <div className="flex items-center gap-2 mb-3 sm:mb-4">
                    <MessageSquareText className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-semibold">Pre Screening</h3>
                    {questionnaireFiltersCount > 0 && (
                      <Badge variant="outline" className="h-5 px-1.5 text-xs font-normal">
                        {questionnaireFiltersCount}
                      </Badge>
                    )}
                  </div>
                  <PreScreeningFilters
                    filters={{
                      questionnaireFilters: localFilters.questionnaireFilters || []
                    }}
                    onFiltersChange={handleQuestionnaireFiltersChange}
                    jobId={jobId}
                  />
                </section>
              )}
            </div>
          </div>
          <ScrollBar />
        </ScrollArea>

        {/* Footer */}
        <DialogFooter className="flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 border-t">
          <Button
            variant="ghost"
            onClick={handleReset}
            type="button"
            size="sm"
            className="text-muted-foreground hover:text-foreground w-full sm:w-auto"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset All
          </Button>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button variant="outline" size="sm" onClick={handleCancel} type="button" className="flex-1 sm:flex-none">
              Cancel
            </Button>
            <Button size="sm" onClick={handleApply} type="button" className="flex-1 sm:flex-none">
              Apply Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 px-1.5 bg-primary-foreground/20 text-primary-foreground">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

