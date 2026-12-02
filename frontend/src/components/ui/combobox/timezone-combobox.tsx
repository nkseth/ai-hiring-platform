'use client';

import * as React from 'react';
import { Check, ChevronDown } from 'lucide-react';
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

export interface Timezone {
  id: string;
  name: string;
  displayName: string;
}

interface TimezoneComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  timezones: Timezone[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  error?: boolean;
  className?: string;
  allowDeselect?: boolean;
}

export function TimezoneCombobox({
  value,
  onValueChange,
  timezones,
  placeholder = "Select timezone",
  searchPlaceholder = "Search timezones...",
  disabled = false,
  error = false,
  className,
  allowDeselect = false
}: TimezoneComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  // Filter timezones based on search term
  const filteredTimezones = React.useMemo(() => {
    if (!timezones || !Array.isArray(timezones)) {
      return [];
    }
    
    if (!search.trim()) {
      return timezones;
    }
    
    const searchLower = search.toLowerCase();
    return timezones.filter((timezone) =>
      timezone.name.toLowerCase().includes(searchLower) ||
      timezone.displayName.toLowerCase().includes(searchLower)
    );
  }, [search, timezones]);

  // Find the selected timezone for display
  const selectedTimezone = React.useMemo(() => {
    if (!timezones || !Array.isArray(timezones) || !value) {
      return undefined;
    }
    return timezones.find((timezone) => timezone.name === value);
  }, [timezones, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'w-full justify-between h-auto min-h-[2.5rem] px-3 py-2',
            !value && 'text-muted-foreground',
            error && 'border-destructive',
            disabled && 'cursor-not-allowed opacity-50',
            className
          )}
          disabled={disabled}
        >
          {selectedTimezone ? (
            <div className="flex items-center min-w-0 flex-1 overflow-hidden">
              <span 
                className="truncate text-left block w-full" 
                title={`${selectedTimezone.displayName}`}
              >
                {selectedTimezone.displayName}
                
              </span>
            </div>
          ) : value ? (
            <span className="truncate text-left block w-full" title={value}>{value}</span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0"
        align="start"
        style={{ width: triggerRef.current?.offsetWidth }}
      >
        <Command>
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {!timezones || timezones.length === 0
                ? 'No timezones available.'
                : 'No results found.'}
            </CommandEmpty>
            <CommandGroup>
              {filteredTimezones.map((timezone) => (
                <CommandItem
                  key={timezone.id}
                  value={`${timezone.name} ${timezone.displayName}`}
                  onSelect={() => {
                    if (allowDeselect && timezone.name === value) {
                      onValueChange('');
                    } else {
                      onValueChange(timezone.name);
                    }
                    setOpen(false);
                  }}
                  className="flex items-start gap-2"
                >
                  <Check
                    className={cn(
                      'mt-1 h-4 w-4 shrink-0',
                      value === timezone.name ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  <div className="flex flex-col gap-1 min-w-0 flex-1 overflow-hidden">
                    <div className="font-medium truncate" title={timezone.displayName}>
                      {timezone.displayName}
                    </div>
                    {timezone.displayName !== timezone.name && (
                      <div className="text-sm text-muted-foreground truncate" title={timezone.name}>
                        {timezone.name}
                      </div>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}