'use client';

import * as React from 'react';
import { Check, ChevronDown, Loader2, RefreshCw } from 'lucide-react';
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

interface LocationOption {
  id: number;
  name: string;
  iso2?: string;
}

interface LocationComboboxProps {
  value?: string;
  onValueChange?: (value: string) => void;
  onSelectionChange?: (option: LocationOption | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  fetchOptions: () => Promise<{ data: LocationOption[] }>;
  disabled?: boolean;
  error?: boolean;
  className?: string;
  allowDeselect?: boolean;
}

export function LocationCombobox({
  value,
  onValueChange,
  onSelectionChange,
  placeholder = 'Select option...',
  searchPlaceholder = 'Search...',
  fetchOptions,
  disabled = false,
  error = false,
  className,
  allowDeselect = false
}: LocationComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [allOptions, setAllOptions] = React.useState<LocationOption[]>([]);
  const [filteredOptions, setFilteredOptions] = React.useState<
    LocationOption[]
  >([]);
  const [loading, setLoading] = React.useState(false);
  const [searchValue, setSearchValue] = React.useState('');
  const [fetchError, setFetchError] = React.useState(false);
  const [hasInitialFetch, setHasInitialFetch] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const loadOptions = React.useCallback(async () => {
    try {
      setLoading(true);
      setFetchError(false);
      const result = await fetchOptions();
      const options = result.data || [];
      setAllOptions(options);
      setFilteredOptions(options);
      setHasInitialFetch(true);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error fetching options:', error);
      setAllOptions([]);
      setFilteredOptions([]);
      setFetchError(true);
      setHasInitialFetch(true);
    } finally {
      setLoading(false);
    }
  }, [fetchOptions]);

  const handleRetry = React.useCallback(() => {
    setHasInitialFetch(false);
    loadOptions();
  }, [loadOptions]);

  // Filter options based on search term
  React.useEffect(() => {
    if (!searchValue.trim()) {
      setFilteredOptions(allOptions);
    } else {
      const filtered = allOptions.filter(
        (option) =>
          option.name.toLowerCase().includes(searchValue.toLowerCase()) ||
          (option.iso2 &&
            option.iso2.toLowerCase().includes(searchValue.toLowerCase()))
      );
      setFilteredOptions(filtered);
    }
  }, [searchValue, allOptions]);

  // Load options when popover opens (only if not fetched before)
  React.useEffect(() => {
    if (open && !hasInitialFetch && !loading) {
      loadOptions();
    }
  }, [open, hasInitialFetch, loading, loadOptions]);

  // Find selected option from all options or use value as fallback
  const selectedOption = React.useMemo(() => {
    if (!value) return null;
    return allOptions.find((option) => option.name === value);
  }, [allOptions, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          ref={triggerRef}
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between',
            !value && 'text-muted-foreground',
            error && 'border-destructive',
            className
          )}
          disabled={disabled}
        >
          {selectedOption ? selectedOption.name : value || placeholder}
          <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className='w-full p-0'
        align='start'
        style={{ width: triggerRef.current?.offsetWidth }}
      >
        <Command>
          <CommandInput
            placeholder={searchPlaceholder}
            value={searchValue}
            onValueChange={setSearchValue}
          />
          <CommandList>
            {loading ? (
              <div className='flex items-center justify-center p-4'>
                <Loader2 className='h-4 w-4 animate-spin' />
                <span className='ml-2 text-sm text-muted-foreground'>Loading...</span>
              </div>
            ) : fetchError ? (
              <div className='p-4 text-center'>
                <div className='text-destructive text-sm mb-3'>
                  Failed to load options. Please try again.
                </div>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleRetry}
                  className='h-8'
                >
                  <RefreshCw className='mr-2 h-3 w-3' />
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <CommandEmpty>
                  {hasInitialFetch && allOptions.length === 0
                    ? 'No options available.'
                    : 'No options found.'}
                </CommandEmpty>
                <CommandGroup>
                  {filteredOptions.map((option) => (
                    <CommandItem
                      key={option.id}
                      value={option.name}
                      onSelect={(currentValue) => {
                        const selectedOpt = filteredOptions.find(
                          (opt) => opt.name === currentValue
                        );
                        if (allowDeselect && currentValue === value) {
                          onValueChange?.('');
                          onSelectionChange?.(null);
                        } else {
                          onValueChange?.(currentValue);
                          onSelectionChange?.(selectedOpt || null);
                        }
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          value === option.name ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      {option.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}