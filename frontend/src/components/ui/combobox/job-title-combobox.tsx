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

interface JobTitleOption {
  id: number;
  name: string;
  isActive: boolean;
}

interface JobTitleResponse {
  data: JobTitleOption[];
}

interface JobTitleComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  fetchOptions: (search: string) => Promise<JobTitleResponse>;
  disabled?: boolean;
  error?: boolean;
  allowDeselect?: boolean;
}

export function JobTitleCombobox({
  value,
  onValueChange,
  placeholder,
  searchPlaceholder,
  fetchOptions,
  disabled = false,
  error = false,
  allowDeselect = false
}: JobTitleComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [options, setOptions] = React.useState<JobTitleOption[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [fetchError, setFetchError] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  // Debounce search to avoid too many API calls
  React.useEffect(() => {
    if (!search.trim()) {
      setOptions([]);
      setFetchError(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      setLoading(true);
      setFetchError(false);

      fetchOptions(search)
        .then((response) => {
          const activeOptions = response.data.filter((o) => o.isActive);
          setOptions(activeOptions);
        })
        .catch(() => {
          setFetchError(true);
          setOptions([]);
        })
        .finally(() => {
          setLoading(false);
        });
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [search, fetchOptions]);

  // Reset when popover is opened
  React.useEffect(() => {
    if (open) {
      setSearch('');
      setOptions([]);
      setFetchError(false);
    }
  }, [open]);

  // Find selected option from current options or use value as fallback
  const selectedOption = React.useMemo(() => {
    if (!value) return null;
    return options.find((option) => option.name === value);
  }, [options, value]);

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
            aria-label='Search job titles'
          />
          <CommandList>
            {loading ? (
              <div className='text-muted-foreground flex items-center justify-center p-4 text-sm'>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                Loading...
              </div>
            ) : fetchError ? (
              <div className='text-destructive p-4 text-sm'>
                Failed to load options. Please try again.
              </div>
            ) : (
              <>
                {/* Show server search results */}
                {options.length > 0 && (
                  <CommandGroup>
                    {options.map((option) => (
                      <CommandItem
                        key={option.id}
                        value={option.name}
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
                )}

                {/* Manual input option - always show when user is typing */}
                {search.trim() && (
                  <CommandGroup>
                    <CommandItem
                      value={search}
                      className='flex items-center'
                      onSelect={() => {
                        onValueChange(search.trim());
                        setOpen(false);
                      }}
                    >
                      <span className='whitespace-nowrap mr-1'>Use job title:</span>
                      <strong className='truncate flex-1' title={search.trim()}>
                        {search.trim()}
                      </strong>
                    </CommandItem>
                  </CommandGroup>
                )}

                {/* Show empty state only when not loading and no search term */}
                {!loading && !search.trim() && (
                  <CommandEmpty>
                    Start typing to search job titles...
                  </CommandEmpty>
                )}
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
