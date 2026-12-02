'use client';

import * as React from 'react';
import { X, Check, ChevronsUpDown, Loader2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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

export interface MultiSelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

interface MultiSelectProps {
  options?: MultiSelectOption[];
  selected?: string[];
  onSelectionChange?: (selected: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  loading?: boolean;
  fetchOptions?: () => Promise<MultiSelectOption[]>;
  className?: string;
  error?: boolean;
  maxHeight?: string;
  showSelectedCount?: boolean;
}

export function MultiSelect({
  options: propOptions = [],
  selected = [],
  onSelectionChange,
  placeholder = 'Select options...',
  searchPlaceholder = 'Search...',
  emptyText = 'No options found.',
  disabled = false,
  loading: propLoading = false,
  fetchOptions,
  className,
  error = false,
  maxHeight = '300px',
  showSelectedCount = true
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [options, setOptions] =
    React.useState<MultiSelectOption[]>(propOptions);
  const [loading, setLoading] = React.useState(propLoading);
  const [searchValue, setSearchValue] = React.useState('');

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

  const selectedOptions = options.filter((option) =>
    selected.includes(option.value)
  );

  const filteredOptions = React.useMemo(() => {
    if (!searchValue) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(searchValue.toLowerCase())
    );
  }, [options, searchValue]);

  const handleSelect = (value: string) => {
    const newSelected = selected.includes(value)
      ? selected.filter((item) => item !== value)
      : [...selected, value];
    onSelectionChange?.(newSelected);
  };

  const handleRemove = (value: string, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const newSelected = selected.filter((item) => item !== value);
    onSelectionChange?.(newSelected);
  };

  const handleClearAll = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onSelectionChange?.([]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'h-auto min-h-10 w-full justify-between',
            error && 'border-destructive',
            className
          )}
          disabled={disabled || loading}
        >
          <div className='flex flex-1 flex-wrap gap-1'>
            {loading ? (
              <div className='flex items-center'>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                Loading...
              </div>
            ) : selectedOptions.length > 0 ? (
              <>
                {selectedOptions.slice(0, 2).map((option) => (
                  <Badge
                    key={option.value}
                    variant='secondary'
                    className='text-xs'
                  >
                    {option.label}
                    <button
                      className='ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2'
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleRemove(option.value, e as any);
                        }
                      }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onClick={(e) => handleRemove(option.value, e)}
                    >
                      <X className='text-muted-foreground hover:text-foreground h-3 w-3' />
                    </button>
                  </Badge>
                ))}
                {selectedOptions.length > 2 && showSelectedCount && (
                  <Badge variant='secondary' className='text-xs'>
                    +{selectedOptions.length - 2} more
                  </Badge>
                )}
              </>
            ) : (
              <span className='text-muted-foreground'>{placeholder}</span>
            )}
          </div>
          <div className='ml-2 flex items-center gap-2'>
            {selected.length > 0 && (
              <button
                onClick={handleClearAll}
                className='text-muted-foreground hover:text-foreground'
              >
                <X className='h-4 w-4' />
              </button>
            )}
            <ChevronsUpDown className='h-4 w-4 shrink-0 opacity-50' />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className='w-full p-0'
        align='start'
        style={{ maxHeight, overflow: 'hidden' }}
      >
        <Command shouldFilter={false}>
          <div className='flex items-center border-b px-3'>
            <Search className='mr-2 h-4 w-4 shrink-0 opacity-50' />
            <CommandInput
              placeholder={searchPlaceholder}
              value={searchValue}
              onValueChange={setSearchValue}
              className='placeholder:text-muted-foreground flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none disabled:cursor-not-allowed disabled:opacity-50'
            />
          </div>
          <CommandList style={{ maxHeight: '250px', overflowY: 'auto' }}>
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
                      selected.includes(option.value)
                        ? 'opacity-100'
                        : 'opacity-0'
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
