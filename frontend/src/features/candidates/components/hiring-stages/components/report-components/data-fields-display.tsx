'use client';

import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertCircle } from 'lucide-react';

interface DataFieldsDisplayProps {
  fields: Array<{
    name: string;
    value: string | number | null | undefined;
    format?: 'badge' | 'text' | 'status';
    isGood?: boolean;
  }>;
  columns?: 1 | 2 | 3 | 4;
  className?: string;
}

export function DataFieldsDisplay({ 
  fields, 
  columns = 1, 
  className 
}: DataFieldsDisplayProps) {
  const getGridClass = () => {
    switch (columns) {
      case 2: return 'grid-cols-2';
      case 3: return 'grid-cols-3';
      case 4: return 'grid-cols-4';
      default: return 'grid-cols-1';
    }
  };
  
  const formatValue = (field: { name: string; value: string | number | null | undefined; format?: 'badge' | 'text' | 'status'; isGood?: boolean; }) => {
    if (field.value === null || field.value === undefined) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-muted-foreground flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                N/A
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p>No data available</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }
    
    if (field.format === 'badge') {
      return (
        <Badge variant="outline" className="text-xs">
          {field.value}
        </Badge>
      );
    }
    
    if (field.format === 'status') {
      return (
        <Badge className={field.isGood ? 'bg-green-500' : 'bg-red-500'}>
          {field.value}
        </Badge>
      );
    }
    
    return (
      <span className="text-sm font-medium">{field.value}</span>
    );
  };

  return (
    <div className={cn(`grid gap-3 ${getGridClass()}`, className)}>
      {fields.map((field, index) => (
        <div key={index} className="flex justify-between items-center">
          <span className="text-xs text-muted-foreground">{field.name}</span>
          {formatValue(field)}
        </div>
      ))}
    </div>
  );
}
