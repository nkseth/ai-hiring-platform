'use client';

import React from 'react';
import { CalendarIcon } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useDashboardDate, DateRange } from '../context/dashboard-date-context';
import { endOfDay, startOfDay, subDays } from 'date-fns';
import { toast } from 'sonner';

// Predefined date range options
const dateRangeOptions = [
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 14 days', days: 14 },
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 90 days', days: 90 }
];

export function GlobalDateRangePicker() {
  const { dateRange, setDateRange } = useDashboardDate();
  const [isOpen, setIsOpen] = React.useState(false);
  const [tempRange, setTempRange] = React.useState<{from?: Date; to?: Date}>({
    from: dateRange.from,
    to: dateRange.to
  });

  // Sync tempRange with actual dateRange whenever the popover opens
  const handleOpenChange = (open: boolean) => {
    if (open) {
      setTempRange({ from: dateRange.from, to: dateRange.to });
    }
    setIsOpen(open);
  };

  // Handle predefined range selection
  const handleQuickSelect = (days: number) => {
    const today = new Date();
    const newRange: DateRange = {
      from: startOfDay(subDays(today, days - 1)), // days-1 because today counts as day 1
      to: endOfDay(today) // Include all of today
    };
    setDateRange(newRange);
    setTempRange({ from: newRange.from, to: newRange.to });
    setIsOpen(false);
  };

  // Handle calendar date selection
  const handleDateSelect = (selectedRange: {from?: Date; to?: Date} | undefined) => {
    if (selectedRange) {
      setTempRange(selectedRange);
      
      // If both dates are selected, validate and apply the range
      if (selectedRange.from && selectedRange.to) {
        // Check if range exceeds 90 days
        const daysDiff = differenceInDays(selectedRange.to, selectedRange.from);
        if (daysDiff > 90) {
          toast.error('Date range cannot exceed 90 days. Please select a shorter period.');
          return;
        }

        const newRange: DateRange = {
          from: startOfDay(selectedRange.from),
          to: endOfDay(selectedRange.to)
        };
        setDateRange(newRange);
        setIsOpen(false);
      }
    }
  };

  // Get current range display text
  const getRangeDisplayText = () => {
    const option = dateRangeOptions.find(opt => {
      const today = new Date();
      const optionFrom = startOfDay(subDays(today, opt.days - 1));
      const optionTo = endOfDay(today);
      
      return Math.abs(dateRange.from.getTime() - optionFrom.getTime()) < 1000 * 60 * 60 && // within 1 hour
             Math.abs(dateRange.to.getTime() - optionTo.getTime()) < 1000 * 60 * 60;
    });

    if (option) {
      return option.label;
    }

    // Custom range format
    return `${format(dateRange.from, 'MMM dd')} - ${format(dateRange.to, 'MMM dd, yyyy')}`;
  };

  return (
    <div className="flex items-center space-x-2">
      <span className="text-sm font-medium text-muted-foreground">Date Range:</span>
      <Popover open={isOpen} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "justify-start text-left font-normal min-w-[240px]",
              !dateRange && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {getRangeDisplayText()}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 flex" align="start">
          <div className="border-r">
            <div className="p-3 space-y-1">
              <p className="text-sm font-medium">Quick Select</p>
              {dateRangeOptions.map((option) => (
                <Button
                  key={option.days}
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => handleQuickSelect(option.days)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="p-3">
            <p className="text-sm font-medium mb-3">Custom Range</p>
            <Calendar
              mode="range"
              defaultMonth={dateRange.from}
              selected={{
                from: tempRange.from,
                to: tempRange.to
              }}
              onSelect={handleDateSelect}
              numberOfMonths={2}
              disabled={(date) => {
                // Disable future dates
                if (date > new Date()) return true;
                
                // If we have a 'from' date selected, disable dates that would create a range > 90 days
                if (tempRange.from && !tempRange.to) {
                  const daysDiff = Math.abs(differenceInDays(date, tempRange.from));
                  return daysDiff > 90;
                }
                
                return false;
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
