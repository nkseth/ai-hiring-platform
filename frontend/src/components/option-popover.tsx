'use client';

import type React from 'react';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ChevronDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

interface PopoverOption {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  color?: string;
}

interface ReusablePopoverProps {
  currentValue: string;
  options: PopoverOption[];
  onValueChange: (value: string) => Promise<void>;
  triggerClassName?: string;
  contentClassName?: string;
  disabled?: boolean;
  successMessage?: (newValue: string, option: PopoverOption) => string;
  errorMessage?: string;
}

export function OptionPopover({
  currentValue,
  options,
  onValueChange,
  triggerClassName,
  contentClassName,
  disabled = false,
  successMessage,
  errorMessage = 'Failed to update value'
}: ReusablePopoverProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const currentOption = options.find((option) => option.value === currentValue);

  const handleValueChange = async (newValue: string) => {
    if (isLoading || newValue === currentValue) return;

    try {
      setIsLoading(true);
      await onValueChange(newValue);

      const option = options.find((opt) => opt.value === newValue);
      if (successMessage && option) {
        toast.success(successMessage(newValue, option));
      }

      setIsOpen(false);
      router.refresh();
    } catch (error: any) {
      console.error('Error updating value:', error);
      toast.error(error.message || errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  if (!currentOption) {
    // Show currentValue in a badge if not found in options
    return (
      <Badge variant='secondary' className={triggerClassName}>
        <span className='truncate'>{currentValue}</span>
      </Badge>
    );
  }

  const Icon = currentOption.icon;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild disabled={disabled || isLoading}>
        <Badge
          variant='secondary'
          className={cn(
            'hover:bg-muted flex cursor-pointer items-center gap-1 transition-colors',
            currentOption.color,
            triggerClassName
          )}
        >
          {isLoading && <Loader2 className='h-3 w-3 animate-spin' />}
          {!isLoading && Icon && <Icon className='h-3 w-3' />}
          <span className='truncate'>{currentOption.label}</span>
          {!isLoading && <ChevronDown className='h-3 w-3 flex-shrink-0' />}
        </Badge>
      </PopoverTrigger>
      <PopoverContent
        className={cn('w-40 p-1', contentClassName)}
        align='start'
      >
        <div className='space-y-1'>
          {options.map((option) => {
            const OptionIcon = option.icon;
            const isSelected = option.value === currentValue;

            return (
              <Button
                key={option.value}
                variant='ghost'
                size='sm'
                className={cn(
                  'h-8 w-full justify-start',
                  isSelected && 'bg-muted'
                )}
                onClick={() => handleValueChange(option.value)}
                disabled={isLoading}
              >
                {OptionIcon && <OptionIcon className='mr-2 h-4 w-4' />}
                <span className='flex-1 text-left'>{option.label}</span>
                {isSelected && <span className='text-xs'>✓</span>}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
