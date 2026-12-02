'use client';

import * as React from 'react';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import type { FilterCriteria } from '../types';

interface StageScoreFilterProps {
  value?: number;
  onChange: (value: number | undefined) => void;
  label?: string;
  showLabel?: boolean;
}

export function StageScoreFilter({
  value,
  onChange,
  label = 'Minimum Score',
  showLabel = true
}: StageScoreFilterProps) {
  return (
    <div className='space-y-3'>
      {showLabel && (
        <div className='flex items-center justify-between'>
          <Label className='text-xs'>{label}</Label>
          <span className='text-muted-foreground text-xs font-medium'>
            {value ?? 0}%
          </span>
        </div>
      )}
      <Slider
        value={[value ?? 0]}
        onValueChange={([val]) => onChange(val > 0 ? val : undefined)}
        max={100}
        step={5}
        className='py-2'
      />
    </div>
  );
}

interface StageFilterProps {
  currentStage?: FilterCriteria['currentStage'];
  stageStatus?: FilterCriteria['stageStatus'];
  onCurrentStageChange: (value: FilterCriteria['currentStage']) => void;
  onStageStatusChange: (value: FilterCriteria['stageStatus']) => void;
  hideStatus?: boolean;
}

export function StageFilter({
  currentStage,
  stageStatus,
  onCurrentStageChange,
  onStageStatusChange,
  hideStatus = false
}: StageFilterProps) {
  const { HIRING_STAGES, STAGE_STATUS_OPTIONS } = React.useMemo(() => {
    return require('../types');
  }, []);

  return (
    <div className='grid grid-cols-2 gap-3'>
      <div className='space-y-2'>
        <Label className='text-xs'>Current Stage</Label>
        <select
          className='border-input placeholder:text-muted-foreground focus-visible:ring-ring flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'
          value={currentStage}
          onChange={(e) =>
            onCurrentStageChange(
              e.target.value as FilterCriteria['currentStage']
            )
          }
        >
          {HIRING_STAGES.map((stage: { value: string; label: string }) => (
            <option key={stage.value} value={stage.value}>
              {stage.label}
            </option>
          ))}
        </select>
      </div>

      {!hideStatus && (
        <div className='space-y-2'>
          <Label className='text-xs'>Stage Status</Label>
          <select
            className='border-input placeholder:text-muted-foreground focus-visible:ring-ring flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'
            value={stageStatus}
            onChange={(e) =>
              onStageStatusChange(
                e.target.value as FilterCriteria['stageStatus']
              )
            }
          >
            {STAGE_STATUS_OPTIONS.map(
              (status: { value: string; label: string }) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              )
            )}
          </select>
        </div>
      )}
    </div>
  );
}

interface AdvanceStageFilterInfoProps {
  previewCount?: number | null;
}

export function AdvanceStageFilterInfo({
  previewCount
}: AdvanceStageFilterInfoProps) {
  return (
    <div className='rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/20'>
      <div className='space-y-2'>
        <p className='text-sm font-medium text-green-700 dark:text-green-400'>
          Advance Stage
        </p>
        <p className='text-xs text-green-600 dark:text-green-500'>
          Candidates will be advanced to the next stage in their hiring flow.
          Only candidates with an in-progress level or available next stage will
          be eligible.
        </p>
        {previewCount !== null && previewCount !== undefined && (
          <p className='pt-1 text-xs text-green-600 dark:text-green-500'>
            <strong>{previewCount}</strong> candidate
            {previewCount !== 1 ? 's' : ''} will be advanced.
          </p>
        )}
      </div>
    </div>
  );
}
