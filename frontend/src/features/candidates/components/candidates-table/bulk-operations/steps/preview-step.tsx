'use client';

import * as React from 'react';
import {
  Eye,
  Users,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import type { PreviewCandidate, BulkActionType } from '../types';

interface PreviewStepProps {
  selectedAction: BulkActionType | null;
  previewCandidates: PreviewCandidate[];
  selectedCandidateIds: Set<number>;
  isPreviewing: boolean;
  onToggleCandidate: (candidateId: number) => void;
  onToggleSelectAll: () => void;
  onGoToFilter: () => void;
}

function getEligibilityIcon(status: PreviewCandidate['eligibilityStatus']) {
  switch (status) {
    case 'ELIGIBLE':
    case 'ELIGIBLE_RESCHEDULE':
      return <CheckCircle2 className='h-4 w-4 text-green-500' />;
    case 'INELIGIBLE':
      return <XCircle className='h-4 w-4 text-red-500' />;
    case 'WARNING':
      return <AlertCircle className='h-4 w-4 text-amber-500' />;
  }
}

function getEligibilityLabel(status: PreviewCandidate['eligibilityStatus']) {
  switch (status) {
    case 'ELIGIBLE':
      return null;
    case 'ELIGIBLE_RESCHEDULE':
      return (
        <Badge
          variant='outline'
          className='border-teal-500/30 text-[10px] text-teal-600 dark:text-teal-400'
        >
          Reschedule
        </Badge>
      );
    case 'INELIGIBLE':
      return null;
    case 'WARNING':
      return null;
  }
}

export function PreviewStep({
  selectedAction,
  previewCandidates,
  selectedCandidateIds,
  isPreviewing,
  onToggleCandidate,
  onToggleSelectAll,
  onGoToFilter
}: PreviewStepProps) {
  const isScreeningCancelOrReschedule =
    selectedAction === 'CANCEL_SCREENING_CALL' ||
    selectedAction === 'RESCHEDULE_SCREENING_CALL';

  const eligibleCandidates = previewCandidates;

  return (
    <div className='space-y-5'>
      <div className='flex items-center justify-between'>
        <div className='space-y-1'>
          <h3 className='flex items-center gap-2 text-sm font-medium'>
            <Eye className='h-4 w-4' />
            Preview Candidates
          </h3>
          <p className='text-muted-foreground text-xs'>
            Review and select candidates for this bulk action
          </p>
        </div>
        <Badge variant='secondary' className='h-7 px-3'>
          <Users className='mr-1.5 h-3 w-3' />
          {selectedCandidateIds.size} / {previewCandidates.length} selected
        </Badge>
      </div>

      {isPreviewing ? (
        <div className='flex items-center justify-center py-12'>
          <Loader2 className='text-muted-foreground h-8 w-8 animate-spin' />
        </div>
      ) : previewCandidates.length > 0 ? (
        <div className='space-y-3'>
          {/* Select All Header */}
          <div className='bg-muted/50 flex items-center justify-between rounded-lg p-3'>
            <div className='flex items-center gap-3'>
              <Checkbox
                checked={
                  eligibleCandidates.length > 0 &&
                  eligibleCandidates.every((c) =>
                    selectedCandidateIds.has(c.id)
                  )
                }
                onCheckedChange={onToggleSelectAll}
              />
              <span className='text-sm font-medium'>Select All</span>
            </div>
            <div className='text-muted-foreground flex items-center gap-2 text-xs'>
              <span className='flex items-center gap-1'>
                <CheckCircle2 className='h-3 w-3 text-green-500' />
                {previewCandidates.length} Eligible
              </span>
            </div>
          </div>

          {/* Candidates List */}
          <ScrollArea className='h-[400px] rounded-lg border'>
            <div className='space-y-1 p-2'>
              {previewCandidates.map((candidate) => {
                const isSelected = selectedCandidateIds.has(candidate.id);

                return (
                  <div
                    key={candidate.id}
                    className={cn(
                      'flex items-center gap-3 rounded-lg p-3 transition-colors',
                      isSelected
                        ? 'bg-primary/5 border-primary/20 border'
                        : 'hover:bg-muted/50'
                    )}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggleCandidate(candidate.id)}
                    />

                    <div className='min-w-0 flex-1'>
                      <div className='flex items-center gap-2'>
                        <span className='truncate text-sm font-medium'>
                          {candidate.name}
                        </span>
                        {getEligibilityIcon(candidate.eligibilityStatus)}
                        {getEligibilityLabel(candidate.eligibilityStatus)}
                      </div>
                      <div className='text-muted-foreground mt-0.5 flex items-center gap-2 text-xs'>
                        <span className='truncate'>
                          {candidate.email || 'No email'}
                        </span>
                        {candidate.phone && (
                          <>
                            <span>•</span>
                            <span>{candidate.phone}</span>
                          </>
                        )}
                      </div>
                      {/* Show scheduled screening info for cancel/reschedule */}
                      {isScreeningCancelOrReschedule &&
                        candidate.scheduledScreening &&
                        candidate.scheduledScreening.length > 0 && (
                          <div className='mt-1 flex items-center gap-1.5'>
                            <Clock className='text-muted-foreground h-3 w-3' />
                            <span className='text-muted-foreground text-[11px]'>
                              Scheduled:{' '}
                              {new Date(
                                candidate.scheduledScreening[0].scheduledAt
                              ).toLocaleString()}
                            </span>
                            <Badge
                              variant='outline'
                              className='h-4 text-[10px]'
                            >
                              {candidate.scheduledScreening[0].status}
                            </Badge>
                          </div>
                        )}
                    </div>

                    <div className='flex shrink-0 flex-col items-end gap-1'>
                      <Badge variant='outline' className='text-xs'>
                        {candidate.currentStage}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          {/* Eligibility Warnings */}
          {previewCandidates.some((c) => c.eligibilityReasons.length > 0) && (
            <div className='rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/20'>
              <div className='flex items-start gap-2'>
                <AlertCircle className='mt-0.5 h-4 w-4 shrink-0 text-amber-500' />
                <div className='space-y-1'>
                  <span className='text-sm font-medium text-amber-700 dark:text-amber-400'>
                    Some candidates are ineligible
                  </span>
                  <ul className='list-inside list-disc text-xs text-amber-600 dark:text-amber-400'>
                    {Array.from(
                      new Set(
                        previewCandidates
                          .filter((c) => c.eligibilityReasons.length > 0)
                          .flatMap((c) => c.eligibilityReasons)
                      )
                    )
                      .slice(0, 3)
                      .map((reason, i) => (
                        <li key={i}>{reason}</li>
                      ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className='flex flex-col items-center justify-center py-12 text-center'>
          <Users className='text-muted-foreground/50 mb-3 h-12 w-12' />
          <p className='text-muted-foreground text-sm'>
            No candidates match your filter criteria
          </p>
          <Button
            variant='link'
            size='sm'
            onClick={onGoToFilter}
            className='mt-2'
          >
            Adjust filters
          </Button>
        </div>
      )}
    </div>
  );
}
