'use client';

import * as React from 'react';
import { Filter, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { HIRING_STAGES, STAGE_STATUS_OPTIONS } from '../types';
import type { BulkActionType, FilterCriteria } from '../types';
import type { FilterField } from '../constants';
import { ACTION_FILTER_FIELDS, ACTION_PREVIOUS_STAGE } from '../constants';
import type { HiringStageType } from '@/types/hiring-flow';
import { AdvanceStageFilterInfo } from '../components/filter-fields';

interface FilterStepProps {
  selectedAction: BulkActionType | null;
  filterCriteria: FilterCriteria;
  onFilterChange: (criteria: FilterCriteria) => void;
  previewCount: number | null;
}

export function FilterStep({
  selectedAction,
  filterCriteria,
  onFilterChange,
  previewCount
}: FilterStepProps) {
  const availableFilters = selectedAction
    ? ACTION_FILTER_FIELDS[selectedAction]
    : [];

  const isScreeningAction =
    selectedAction === 'CANCEL_SCREENING_CALL' ||
    selectedAction === 'RESCHEDULE_SCREENING_CALL';

  const isAdvanceStage = selectedAction === 'ADVANCE_STAGE';

  return (
    <div className='space-y-5'>
      <div className='flex items-center justify-between'>
        <div className='space-y-1'>
          <h3 className='flex items-center gap-2 text-sm font-medium'>
            <Filter className='h-4 w-4' />
            Filter candidates
          </h3>
          <p className='text-muted-foreground text-xs'>
            Define which candidates this action applies to
          </p>
        </div>
        {previewCount !== null && (
          <Badge variant='secondary' className='h-7 px-3'>
            <Users className='mr-1.5 h-3 w-3' />
            {previewCount} candidates
          </Badge>
        )}
      </div>

      <div className='space-y-4'>
        {/* For cancel/reschedule screening — show info about auto-filtering */}
        {isScreeningAction && availableFilters.length === 0 && (
          <div className='bg-muted/50 rounded-lg p-4 text-center'>
            <p className='text-muted-foreground text-sm'>
              Candidates with scheduled screening calls in the{' '}
              <strong>SCREENING</strong> stage will be automatically identified.
            </p>
            <p className='text-muted-foreground mt-2 text-xs'>
              No additional filters are needed — click &quot;Preview
              Candidates&quot; to continue.
            </p>
          </div>
        )}

        {/* Advance Stage - Show info card with optional filters */}
        {isAdvanceStage && (
          <>
            <AdvanceStageFilterInfo previewCount={previewCount} />
            <StageFilterFields
              currentStage={filterCriteria.currentStage}
              stageStatus={filterCriteria.stageStatus}
              onCurrentStageChange={(value) =>
                onFilterChange({ ...filterCriteria, currentStage: value })
              }
              onStageStatusChange={(value) =>
                onFilterChange({ ...filterCriteria, stageStatus: value })
              }
              hideStatus
            />
          </>
        )}

        {/* Stage Filter */}
        {!isAdvanceStage && availableFilters.includes('stage') && (
          <StageFilterFields
            currentStage={filterCriteria.currentStage}
            stageStatus={filterCriteria.stageStatus}
            onCurrentStageChange={(value) =>
              onFilterChange({ ...filterCriteria, currentStage: value })
            }
            onStageStatusChange={(value) =>
              onFilterChange({ ...filterCriteria, stageStatus: value })
            }
          />
        )}

        {/* Score Filter */}
        {availableFilters.includes('minScore') && (
          <ScoreFilterField
            value={filterCriteria.stageScoreMin}
            onChange={(value) =>
              onFilterChange({ ...filterCriteria, stageScoreMin: value })
            }
            label={
              selectedAction && ACTION_PREVIOUS_STAGE[selectedAction]
                ? `Minimum Score (from ${ACTION_PREVIOUS_STAGE[selectedAction]} stage)`
                : 'Minimum Score'
            }
          />
        )}
      </div>
    </div>
  );
}

interface StageFilterFieldsProps {
  currentStage?: FilterCriteria['currentStage'];
  stageStatus?: FilterCriteria['stageStatus'];
  onCurrentStageChange: (value: FilterCriteria['currentStage']) => void;
  onStageStatusChange: (value: FilterCriteria['stageStatus']) => void;
  hideStatus?: boolean;
}

function StageFilterFields({
  currentStage,
  stageStatus,
  onCurrentStageChange,
  onStageStatusChange,
  hideStatus = false
}: StageFilterFieldsProps) {
  return (
    <div className='grid grid-cols-2 gap-3'>
      <div className='space-y-2'>
        <Label className='text-xs'>Current Stage</Label>
        <Select
          value={currentStage}
          onValueChange={(val) => onCurrentStageChange(val as HiringStageType)}
        >
          <SelectTrigger className='h-9'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {HIRING_STAGES.map((stage) => (
              <SelectItem key={stage.value} value={stage.value}>
                {stage.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!hideStatus && (
        <div className='space-y-2'>
          <Label className='text-xs'>Stage Status</Label>
          <Select
            value={stageStatus}
            onValueChange={(val) =>
              onStageStatusChange(val as FilterCriteria['stageStatus'])
            }
          >
            <SelectTrigger className='h-9'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAGE_STATUS_OPTIONS.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}

interface ScoreFilterFieldProps {
  value?: number;
  onChange: (value: number | undefined) => void;
  label?: string;
}

function ScoreFilterField({ value, onChange, label }: ScoreFilterFieldProps) {
  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between'>
        <Label className='text-xs'>{label || 'Minimum Score'}</Label>
        <span className='text-muted-foreground text-xs font-medium'>
          {value ?? 0}
        </span>
      </div>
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
