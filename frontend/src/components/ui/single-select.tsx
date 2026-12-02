'use client';

import * as React from 'react';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

interface SingleSelectProps {
  options?: SelectOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  loading?: boolean;
  fetchOptions?: () => Promise<SelectOption[]>;
  className?: string;
  error?: boolean;
}

export function SingleSelect({
  options: propOptions = [],
  value,
  onValueChange,
  placeholder = 'Select option...',
  searchPlaceholder = 'Search...',
  emptyText = 'No options found.',
  disabled = false,
  loading: propLoading = false,
  fetchOptions,
  className,
  error = false
}: SingleSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [options, setOptions] = React.useState<SelectOption[]>(propOptions);
  const [loading, setLoading] = React.useState(propLoading);
  const [searchValue, setSearchValue] = React.useState('');
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  // Fetch options when component mounts or when fetchOptions changes
  React.useEffect(() => {
    if (fetchOptions && options.length === 0) {
      setLoading(true);
      fetchOptions()
        .then((fetchedOptions) => {
          setOptions(fetchedOptions);
        })
        .catch((error) => {
          console.error('Error fetching options:', error);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [fetchOptions, options.length]);

  // Update options when propOptions change
  React.useEffect(() => {
    if (propOptions.length > 0) {
      setOptions(propOptions);
    }
  }, [propOptions]);

  const selectedOption = options.find((option) => option.value === value);

  const filteredOptions = React.useMemo(() => {
    if (!searchValue) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(searchValue.toLowerCase())
    );
  }, [options, searchValue]);

  const handleSelect = (selectedValue: string) => {
    if (selectedValue === value) {
      onValueChange?.('');
    } else {
      onValueChange?.(selectedValue);
    }
    setOpen(false);
    setSearchValue('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between',
            !value && 'text-muted-foreground',
            error && 'border-destructive',
            className
          )}
          disabled={disabled || loading}
        >
          <span className='truncate'>
            {loading ? (
              <div className='flex items-center'>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                Loading...
              </div>
            ) : selectedOption ? (
              selectedOption.label
            ) : (
              placeholder
            )}
          </span>
          <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className='p-0'
        align='start'
        style={{ width: triggerRef.current?.offsetWidth }}
      >
        <Command shouldFilter={false}>
          {/* CommandInput already renders a search icon; don't duplicate it here */}
          <CommandInput
            placeholder={searchPlaceholder}
            value={searchValue}
            onValueChange={setSearchValue}
            className='flex h-10 w-full rounded-md py-3 text-sm outline-none disabled:cursor-not-allowed disabled:opacity-50'
          />
          <CommandList>
            <CommandEmpty>
              {loading ? (
                <div className='flex items-center justify-center py-6'>
                  <Loader2 className='h-4 w-4 animate-spin' />
                  <span className='ml-2'>Loading options...</span>
                </div>
              ) : (
                emptyText
              )}
            </CommandEmpty>
            <CommandGroup>
              {filteredOptions.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.value}
                  onSelect={() => handleSelect(option.value)}
                  disabled={option.disabled}
                  className='cursor-pointer'
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      value === option.value ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  <span className='truncate'>{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
