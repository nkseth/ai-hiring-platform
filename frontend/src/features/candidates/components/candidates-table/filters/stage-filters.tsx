'use client';

import * as React from 'react';
import { Plus, Trash2, Check, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { HiringStageType } from '@/types/hiring-flow';

export interface StageFilter {
  hiringStage: string;
  status: string;
  minStageScore?: number;
}

export interface StageFiltersState {
  stageFilters: StageFilter[];
}

interface StageFiltersProps {
  filters: StageFiltersState;
  onFiltersChange: (filters: StageFiltersState) => void;
}

const HIRING_STAGE_OPTIONS = [
  { label: 'Sourcing', value: HiringStageType.SOURCING },
  { label: 'Screening', value: HiringStageType.SCREENING },
  { label: 'Assessment', value: HiringStageType.ASSESSMENT },
  { label: 'Interview', value: HiringStageType.INTERVIEW },
  { label: 'Offer', value: HiringStageType.OFFER },
  { label: 'Hiring', value: HiringStageType.HIRING }
];

const STAGE_STATUS_OPTIONS = [
  { label: 'Not Started', value: 'NOT_STARTED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Failed', value: 'FAILED' },
  { label: 'Skipped', value: 'SKIPPED' }
];

export function StageFilters({ filters, onFiltersChange }: StageFiltersProps) {
  const maxStageFilters = 4;
  
  const addStageFilter = () => {
    if (filters.stageFilters.length >= maxStageFilters) return;
    
    onFiltersChange({
      stageFilters: [
        ...filters.stageFilters,
        { hiringStage: '', status: '', minStageScore: undefined }
      ]
    });
  };

  const removeStageFilter = (index: number) => {
    onFiltersChange({
      stageFilters: filters.stageFilters.filter((_, i) => i !== index)
    });
  };

  const updateStageFilter = (index: number, updates: Partial<StageFilter>) => {
    const newFilters = [...filters.stageFilters];
    newFilters[index] = { ...newFilters[index], ...updates };
    
    // Clear minStageScore if status is not COMPLETED
    if (updates.status !== undefined && updates.status !== 'COMPLETED') {
      newFilters[index].minStageScore = undefined;
    }
    
    onFiltersChange({ stageFilters: newFilters });
  };

  return (
    <div className="space-y-3">
      {filters.stageFilters.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 px-4 border border-dashed rounded-lg">
          <p className="text-sm text-muted-foreground mb-1">No stage filters added</p>
          <p className="text-xs text-muted-foreground mb-3">
            Filter candidates by their hiring stage progress
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addStageFilter}
            disabled={filters.stageFilters.length >= maxStageFilters}
            className="h-8"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Stage Filter
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-2 max-h-[260px] overflow-y-auto">
            {filters.stageFilters.map((filter, index) => (
              <div
                key={index}
                className="rounded-md border p-3"
              >
                <div className="grid grid-cols-1 gap-3">
                  {/* Row 1: Stage and Status */}
                  <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs text-muted-foreground">
                        Stage
                      </label>
                      <StageSelect
                        value={filter.hiringStage}
                        onChange={(value) => {
                          // Clear status and score when stage is deselected
                          if (!value) {
                            updateStageFilter(index, {
                              hiringStage: value,
                              status: '',
                              minStageScore: undefined
                            });
                          } else {
                            updateStageFilter(index, { hiringStage: value });
                          }
                        }}
                        options={HIRING_STAGE_OPTIONS}
                        placeholder="Select stage..."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-muted-foreground">
                        Status
                      </label>
                      <StageSelect
                        value={filter.status}
                        onChange={(value) => updateStageFilter(index, { status: value })}
                        options={STAGE_STATUS_OPTIONS}
                        placeholder="Select status..."
                      />
                    </div>
                  </div>

                  {/* Row 2: Min Score */}
                  <div className="flex items-end gap-3">
                    <div className="flex-1 space-y-1.5">
                      <label className="text-xs text-muted-foreground">
                        Min Score
                        {filter.status !== 'COMPLETED' && (
                          <span className="ml-1 opacity-60">(Completed only)</span>
                        )}
                      </label>
                      <Input
                        type="number"
                        inputMode="numeric"
                        placeholder="Enter minimum score..."
                        value={filter.minStageScore || ''}
                        onChange={(e) => {
                          const value = e.target.value;
                          const numValue = Number(value);
                          updateStageFilter(
                            index,
                            { minStageScore: value === '' ? undefined : Math.min(100, Math.max(0, numValue)) }
                          );
                        }}
                        min={0}
                        max={100}
                        disabled={filter.status !== 'COMPLETED'}
                        className="h-9"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeStageFilter(index)}
                      className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addStageFilter}
            disabled={filters.stageFilters.length >= maxStageFilters}
            className="w-full h-9 border-dashed"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Another Stage {filters.stageFilters.length >= maxStageFilters && `(Max ${maxStageFilters})`}
          </Button>
        </>
      )}
    </div>
  );
}

function StageSelect({
  value,
  onChange,
  options,
  placeholder
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  placeholder: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-between h-9 font-normal">
          <span className="truncate">
            {value ? (
              options.find(opt => opt.value === value)?.label || placeholder
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </span>
          {value && (
            <span
              role="button"
              aria-label="Clear"
              className="ml-2 shrink-0 rounded-sm p-0.5 transition-colors cursor-pointer"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange('');
              }}
            >
              <XCircle className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-1" align="start">
        <div className="space-y-1">
          {options.map((option) => {
            const isSelected = value === option.value;
            return (
              <Button
                key={option.value}
                variant="ghost"
                size="sm"
                className="w-full justify-start h-8 font-normal"
                onClick={() => {
                  onChange(isSelected ? '' : option.value);
                  setOpen(false);
                }}
              >
                <div
                  className={cn(
                    'border-primary flex size-4 items-center justify-center rounded-sm border mr-2',
                    isSelected
                      ? 'bg-primary text-primary-foreground'
                      : 'opacity-50'
                  )}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                </div>
                {option.label}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
