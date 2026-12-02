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
import { useDebounce } from '@/hooks/use-debounce';

interface JobOption {
  id: number;
  title: string;
}

interface JobResponse {
  jobs: JobOption[];
}

interface JobsComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  fetchJobs: (search?: string) => Promise<JobResponse>;
  disabled?: boolean;
  error?: boolean;
  allowDeselect?: boolean;
}

export function JobsCombobox({
  value,
  onValueChange,
  placeholder,
  searchPlaceholder,
  fetchJobs,
  disabled = false,
  error = false,
  allowDeselect = false
}: JobsComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [jobs, setJobs] = React.useState<JobOption[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [fetchError, setFetchError] = React.useState(false);
  const [hasInitialFetch, setHasInitialFetch] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  // Debounce search to avoid too many API calls
  const debouncedSearch = useDebounce(search, 300);

  const loadJobs = React.useCallback(async (searchQuery?: string) => {
    try {
      setLoading(true);
      setFetchError(false);
      const response = await fetchJobs(searchQuery);
      const jobList = response?.jobs || [];
      setJobs(jobList);
      setHasInitialFetch(true);
    } catch (error) {
      setJobs([]);
      setFetchError(true);
      setHasInitialFetch(true);
    } finally {
      setLoading(false);
    }
  }, [fetchJobs]);

  const handleRetry = React.useCallback(() => {
    setHasInitialFetch(false);
    setFetchError(false);
    loadJobs(debouncedSearch);
  }, [loadJobs, debouncedSearch]);

  const handleSearchChange = React.useCallback((searchValue: string) => {
    setSearch(searchValue);
  }, []);

  // Load jobs when search changes (debounced)
  React.useEffect(() => {
    if (hasInitialFetch) {
      loadJobs(debouncedSearch);
    }
  }, [debouncedSearch, loadJobs, hasInitialFetch]);

  // Initial load when combobox opens
  React.useEffect(() => {
    if (open && !hasInitialFetch && !loading) {
      loadJobs();
    }
  }, [open, hasInitialFetch, loading, loadJobs]);

  // Find selected job with safety checks
  const selectedJob = React.useMemo(() => {
    if (!jobs || !Array.isArray(jobs) || !value || value === 'all') return null;
    return jobs.find((job) => job.id.toString() === value);
  }, [jobs, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between text-left',
            error && 'border-destructive',
            disabled && 'cursor-not-allowed opacity-50'
          )}
          disabled={disabled}
        >
          <span className='truncate'>
            {selectedJob ? selectedJob.title : placeholder}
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
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={handleSearchChange}
          />
          <CommandList>
            {loading ? (
              <div className="text-muted-foreground flex items-center justify-center p-4 text-sm">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {search ? 'Searching...' : 'Loading...'}
              </div>
            ) : fetchError ? (
              <div className="p-4 text-center">
                <div className="text-destructive text-sm mb-3">
                  Failed to load jobs. Please try again.
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  className="h-8"
                >
                  <RefreshCw className="mr-2 h-3 w-3" />
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <CommandEmpty>
                  {hasInitialFetch && jobs.length === 0
                    ? search 
                      ? `No jobs found for "${search}"`
                      : 'No published jobs available.'
                    : 'No results found.'}
                </CommandEmpty>
                <CommandGroup>
                  {/* All jobs option */}
                  <CommandItem
                    key="all"
                    value="all"
                    onSelect={() => {
                      if (allowDeselect && value === 'all') {
                        onValueChange('');
                      } else {
                        onValueChange('all');
                      }
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === 'all' ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    All Jobs
                  </CommandItem>

                  {/* Job results */}
                  {jobs.map((job) => (
                    <CommandItem
                      key={job.id}
                      value={job.id.toString()}
                      onSelect={() => {
                        const jobIdStr = job.id.toString();
                        if (allowDeselect && value === jobIdStr) {
                          onValueChange('');
                        } else {
                          onValueChange(jobIdStr);
                        }
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          value === job.id.toString() ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      {job.title}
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