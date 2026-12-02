'use client';

import * as React from 'react';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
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

import { fetchAssessments } from '@/lib/actions/metadata';

// Debounce helper
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = React.useState(value);

  React.useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debounced;
}

interface AssessmentOption {
  id: number;
  name: string;
  status?: string;
}

interface AssessmentComboboxProps {
  value: number | null; // Selected assessment_id
  onValueChange: (id: number | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  error?: boolean;
  allowDeselect?: boolean;
}

export function AssessmentCombobox({
  value,
  onValueChange,
  placeholder = 'Select Assessment',
  searchPlaceholder = 'Search assessments...',
  disabled = false,
  error = false,
  allowDeselect = true
}: AssessmentComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [allOptions, setAllOptions] = React.useState<AssessmentOption[]>([]);
  const [filteredOptions, setFilteredOptions] = React.useState<
    AssessmentOption[]
  >([]);
  const [loading, setLoading] = React.useState(false);
  const [initialLoading, setInitialLoading] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [fetchError, setFetchError] = React.useState(false);
  const [hasInitialFetch, setHasInitialFetch] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const debouncedSearch = useDebounce(search, 400);

  const loadOptions = React.useCallback(async (isInitialLoad = false) => {
    try {
      if (isInitialLoad) {
        setInitialLoading(true);
      } else {
        setLoading(true);
      }
      setFetchError(false);
      const response = await fetchAssessments(debouncedSearch);
      const results = response?.assessments ?? [];
      const activeOptions: AssessmentOption[] = results.map((option: any) => ({
        id: option.assessment_id,
        name: option.assessment_name,
        status: option.assessment_status
      }));

      setAllOptions(activeOptions);
      setFilteredOptions(activeOptions);
      setHasInitialFetch(true);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error fetching assessments:', error);
      setAllOptions([]);
      setFilteredOptions([]);
      setFetchError(true);
      setHasInitialFetch(true);
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [debouncedSearch]);

  // Load options on mount if there's an initial value
  React.useEffect(() => {
    if (value && !hasInitialFetch && !loading && !initialLoading) {
      loadOptions(true);
    }
  }, [value, hasInitialFetch, loading, initialLoading, loadOptions]);

  // Load when popover opens
  React.useEffect(() => {
    if (open && !hasInitialFetch && !loading) {
      loadOptions();
    }
  }, [open, hasInitialFetch, loading, loadOptions]);

  // Reload when search changes and popover is open
  React.useEffect(() => {
    if (open && hasInitialFetch) {
      loadOptions();
    }
  }, [debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  // Apply filtering when search changes
  React.useEffect(() => {
    if (!search.trim()) {
      setFilteredOptions(allOptions);
    } else {
      const filtered = allOptions.filter((option) =>
        option.name.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredOptions(filtered);
    }
  }, [search, allOptions]);

  // Find selected option from all options or use value as fallback
  const selectedOption = React.useMemo(() => {
    if (!value) return null;
    return allOptions.find((option) => option.id === value);
  }, [allOptions, value]);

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
            disabled && 'cursor-not-allowed opacity-50'
          )}
          disabled={disabled}
        >
          {initialLoading ? (
            <span className='flex items-center'>
              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              Loading...
            </span>
          ) : selectedOption ? (
            selectedOption.name
          ) : (
            placeholder
          )}
          <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className='p-0'
        align='start'
        style={{ width: triggerRef.current?.offsetWidth }}
      >
        <Command>
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {loading ? (
                <div className='text-muted-foreground flex items-center justify-center p-4 text-sm'>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  Loading...
                </div>
              ) : fetchError ? (
                <div className='text-destructive p-4 text-sm'>
                  Failed to load assessments. Please try again later.
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className='text-primary p-4 text-sm'>
                  There are currently no active assessments. Please create or start an
                  assessment.
                </div>
              ) : (
                <CommandGroup>
                  {filteredOptions.map((option) => (
                    <CommandItem
                      key={option.id}
                      value={option.name}
                      onSelect={() => {
                        if (allowDeselect && option.id === value) {
                          onValueChange(null);
                        } else {
                          onValueChange(option.id);
                        }
                        setOpen(false);
                      }}
                    >
                      <div className='flex w-full items-center justify-between'>
                        <div className='flex items-center'>
                          <Check
                            className={cn(
                              'mr-2 h-4 w-4',
                              value === option.id ? 'opacity-100' : 'opacity-0'
                            )}
                          />
                          {option.name}
                        </div>
                        {/* Status aligned right */}
                        {option.status && (
                          <span className='text-muted-foreground ml-2 text-xs'>
                            {option.status}
                          </span>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
