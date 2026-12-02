'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { DataTableGlobalSearch } from './data-table-global-search';

import type { Column } from '@tanstack/react-table';
import type { PostDataTableFilters } from '@/hooks/use-post-data-table';
import { GlobalFilters, GlobalFiltersState } from '@/features/candidates/components/candidates-table/filters/global-filters';
import { PreScreeningFiltersState, PreScreeningFilters } from '@/features/candidates/components/candidates-table/filters/questionnaire-filters';
import { StageFiltersState, StageFilters } from '@/features/candidates/components/candidates-table/filters/stage-filters';

interface PostTableFilterDialogProps<TData> {
  columns?: Column<TData, unknown>[];
  filters: PostDataTableFilters;
  onFiltersChange: (filters: PostDataTableFilters) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  onResetAll?: () => void;
  jobId?: string;
}

export function PostTableFilterDialog<TData>({
  filters,
  onFiltersChange,
  searchValue = '',
  onSearchChange,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
  onResetAll,
  jobId
}: PostTableFilterDialogProps<TData>) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;

  const [localFilters, setLocalFilters] = React.useState<PostDataTableFilters>(filters);
  const [localSearch, setLocalSearch] = React.useState(searchValue);

  // Sync local state with props when dialog opens
  React.useEffect(() => {
    if (open) {
      setLocalFilters(filters);
      setLocalSearch(searchValue);
    }
  }, [open, filters, searchValue]);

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

    // Apply search
    if (onSearchChange) {
      onSearchChange(localSearch);
    }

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
    setLocalSearch('');
    
    // Apply reset immediately to sync with toolbar
    onFiltersChange(resetFilters);
    if (onSearchChange) {
      onSearchChange('');
    }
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
  const activeFiltersCount =
    (localFilters.riskStatus ? 1 : 0) +
    (localFilters.overallScore !== undefined && localFilters.overallScore !== null ? 1 : 0) +
    (localFilters.appliedDateFrom || localFilters.appliedDateTo ? 1 : 0) +
    (localFilters.stageFilters?.length || 0) +
    (localFilters.questionnaireFilters?.length || 0);

  return (
    <Dialog open={open} onOpenChange={setOpen} modal>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        className="max-w-[95vw] lg:max-w-6xl flex flex-col max-h-[90vh]"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Filter & Search</DialogTitle>
            {activeFiltersCount > 0 && (
              <span className="text-sm text-muted-foreground">
                {activeFiltersCount} active filter{activeFiltersCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-4 flex-1 overflow-hidden">
          {/* Global Search */}
          {onSearchChange && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">Search</span>
              </div>
              <DataTableGlobalSearch
                value={localSearch}
                onChange={setLocalSearch}
                className="w-full"
              />
            </div>
          )}

          {onSearchChange && <Separator />}

          <ScrollArea className="flex-1 -mr-4 pr-4">
            <div className="space-y-6">
              {/* Global Filters */}
              <GlobalFilters
                filters={{
                  riskStatus: localFilters.riskStatus,
                  overallScore: localFilters.overallScore,
                  appliedDateFrom: localFilters.appliedDateFrom,
                  appliedDateTo: localFilters.appliedDateTo
                }}
                onFiltersChange={handleGlobalFiltersChange}
              />

              <Separator />

              {/* Responsive Grid Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Stage Filters - Takes 2/3 on desktop */}
                <div className="lg:col-span-2">
                  <StageFilters
                    filters={{
                      stageFilters: localFilters.stageFilters || []
                    }}
                    onFiltersChange={handleStageFiltersChange}
                  />
                </div>

                {/* Questionnaire Filters - Takes 1/3 on desktop */}
                <div className="lg:col-span-1">
                  {jobId && (
                    <PreScreeningFilters
                      filters={{
                        questionnaireFilters: localFilters.questionnaireFilters || []
                      }}
                      onFiltersChange={handleQuestionnaireFiltersChange}
                      jobId={jobId}
                    />
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="flex-row justify-between items-center gap-2 pt-4 border-t">
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={handleReset}
              type="button"
              className="text-muted-foreground hover:text-foreground"
            >
              Reset All
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCancel} type="button">
              Cancel
            </Button>
            <Button onClick={handleApply} type="button">
              Apply Filters
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

