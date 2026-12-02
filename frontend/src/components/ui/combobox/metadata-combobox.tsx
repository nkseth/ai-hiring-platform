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

interface MetadataOption {
  id: number;
  name: string;
  isActive: boolean;
}

interface MetadataResponse {
  data: MetadataOption[];
}

interface MetadataComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  fetchOptions: () => Promise<MetadataResponse>;
  disabled?: boolean;
  error?: boolean;
  allowDeselect?: boolean;
}

export function MetadataCombobox({
  value,
  onValueChange,
  placeholder,
  searchPlaceholder,
  fetchOptions,
  disabled = false,
  error = false,
  allowDeselect = false
}: MetadataComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [allOptions, setAllOptions] = React.useState<MetadataOption[]>([]);
  const [filteredOptions, setFilteredOptions] = React.useState<
    MetadataOption[]
  >([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [fetchError, setFetchError] = React.useState(false);
  const [hasInitialFetch, setHasInitialFetch] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const loadOptions = React.useCallback(async () => {
    try {
      setLoading(true);
      setFetchError(false);
      const response = await fetchOptions();
      const activeOptions = response.data.filter((option) => option.isActive);
      setAllOptions(activeOptions);
      setFilteredOptions(activeOptions);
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
    if (!search.trim()) {
      setFilteredOptions(allOptions);
    } else {
      const filtered = allOptions.filter((option) =>
        option.name.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredOptions(filtered);
    }
  }, [search, allOptions]);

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
          ref={triggerRef}
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between overflow-hidden',
            !value && 'text-muted-foreground',
            error && 'border-destructive',
            disabled && 'cursor-not-allowed opacity-50'
          )}
          disabled={disabled}
        >
          <span className='truncate flex-1 text-left min-w-0 mr-2'>
            {selectedOption ? selectedOption.name : value || placeholder}
          </span>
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
                    : 'No results found.'}
                </CommandEmpty>
                <CommandGroup>
                  {filteredOptions.map((option) => (
                    <CommandItem
                      key={`${option.id}-${option.name}`}
                      value={`${option.id}-${option.name}`}
                      keywords={[option.name]}
                      onSelect={() => {
                        if (allowDeselect && option.name === value) {
                          onValueChange('');
                        } else {
                          onValueChange(option.name);
                        }
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4 shrink-0',
                          value === option.name ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      <span className='truncate flex-1' title={option.name}>
                        {option.name}
                      </span>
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