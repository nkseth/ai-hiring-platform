'use client';

import * as React from 'react';
import { CalendarIcon, XCircle, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';

export interface GlobalFiltersState {
  riskStatus?: string;
  overallScore?: number;
  appliedDateFrom?: string;
  appliedDateTo?: string;
}

interface GlobalFiltersProps {
  filters: GlobalFiltersState;
  onFiltersChange: (filters: GlobalFiltersState) => void;
}

const RISK_STATUS_OPTIONS = [
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' }
];

export function GlobalFilters({ filters, onFiltersChange }: GlobalFiltersProps) {
  const handleChange = (key: keyof GlobalFiltersState, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Risk Status */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Risk Status</label>
        <RiskStatusSelect
          value={filters.riskStatus}
          onChange={(value) => handleChange('riskStatus', value)}
        />
      </div>

      {/* Overall Score */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Min Overall Score</label>
        <Input
          type="number"
          inputMode="numeric"
          placeholder="Enter minimum score..."
          value={filters.overallScore || ''}
          onChange={(e) => {
            const value = e.target.value;
            const numValue = Number(value);
            handleChange('overallScore', value === '' ? undefined : Math.min(100, Math.max(0, numValue)));
          }}
          min={0}
          max={100}
          className="h-9"
        />
      </div>

      {/* Applied Date Range */}
      <div className="space-y-2 sm:col-span-2 lg:col-span-1">
        <label className="text-sm font-medium text-foreground">Applied Date Range</label>
        <DateRangeInput
          fromValue={filters.appliedDateFrom}
          toValue={filters.appliedDateTo}
          onRangeChange={(from, to) => {
            onFiltersChange({
              ...filters,
              appliedDateFrom: from,
              appliedDateTo: to
            });
          }}
        />
      </div>
    </div>
  );
}

function RiskStatusSelect({
  value,
  onChange
}: {
  value?: string;
  onChange: (value: any) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-between h-9 font-normal">
          <span className="truncate">
            {value ? (
              RISK_STATUS_OPTIONS.find(opt => opt.value === value)?.label || 'Select'
            ) : (
              <span className="text-muted-foreground">Select risk status...</span>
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
                onChange(undefined);
              }}
            >
              <XCircle className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-1" align="start">
        <div className="space-y-1">
          {RISK_STATUS_OPTIONS.map((option) => {
            const isSelected = value === option.value;
            return (
              <Button
                key={option.value}
                variant="ghost"
                size="sm"
                className="w-full justify-start h-8 font-normal"
                onClick={() => {
                  onChange(isSelected ? undefined : option.value);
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

function DateRangeInput({
  fromValue,
  toValue,
  onRangeChange
}: {
  fromValue?: string;
  toValue?: string;
  onRangeChange: (from: string | undefined, to: string | undefined) => void;
}) {
  const [open, setOpen] = React.useState(false);

  const dateRange: DateRange = {
    from: fromValue ? new Date(fromValue) : undefined,
    to: toValue ? new Date(toValue) : undefined
  };
  const hasValue = dateRange.from || dateRange.to;

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-start h-9 font-normal">
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
          {hasValue ? (
            <>
              <span className="flex-1 text-left truncate">
                {dateRange.from && dateRange.to
                  ? `${formatDate(dateRange.from)} - ${formatDate(dateRange.to)}`
                  : formatDate(dateRange.from ?? dateRange.to!)}
              </span>
              <XCircle
                className="ml-2 h-4 w-4 shrink-0 cursor-pointer opacity-70 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  onRangeChange(undefined, undefined);
                }}
              />
            </>
          ) : (
            <span className="text-muted-foreground">Pick a date range</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          initialFocus
          mode="range"
          selected={dateRange}
          onSelect={(range) => {
            onRangeChange(
              range?.from?.toISOString(),
              range?.to?.toISOString()
            );
            if (range?.from && range?.to) {
              setOpen(false);
            }
          }}
          numberOfMonths={2}
        />
      </PopoverContent>
    </Popover>
  );
}
