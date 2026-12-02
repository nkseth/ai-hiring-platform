'use client';

import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import * as React from 'react';

interface DataTableGlobalSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  debounceMs?: number;
}

export function DataTableGlobalSearch({
  value,
  onChange,
  placeholder = 'Search all columns...',
  className,
  debounceMs = 300
}: DataTableGlobalSearchProps) {
  const [localValue, setLocalValue] = React.useState(value);
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  // Update local value when prop changes
  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value;
    setLocalValue(newValue);

    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new timer
    debounceTimerRef.current = setTimeout(() => {
      onChange(newValue);
    }, debounceMs);
  };

  return (
    <div className={`relative ${className}`}>
      <Search className='text-muted-foreground absolute top-2.5 left-2 h-4 w-4' />
      <Input
        placeholder={placeholder}
        value={localValue}
        onChange={handleChange}
        className='h-8 w-[200px] pl-8 lg:w-[300px]'
      />
    </div>
  );
}
