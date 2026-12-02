'use client';

import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertCircle, CheckCircle, Clock } from 'lucide-react';

type StatusType = 'risk' | 'stage' | 'score' | 'processing';

interface StatusBadgeProps {
  status: string;
  type: StatusType;
  tooltipText?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function StatusBadge({ 
  status, 
  type,
  tooltipText,
  size = 'md'
}: StatusBadgeProps) {
  const getIcon = () => {
    switch (type) {
      case 'risk':
        return <Shield className={cn(
          'mr-1',
          size === 'sm' ? 'h-2.5 w-2.5' : 
          size === 'md' ? 'h-3 w-3' : 
          'h-4 w-4'
        )} />;
      case 'stage':
        return <CheckCircle className={cn(
          'mr-1',
          size === 'sm' ? 'h-2.5 w-2.5' : 
          size === 'md' ? 'h-3 w-3' : 
          'h-4 w-4'
        )} />;
      case 'score':
        return <AlertCircle className={cn(
          'mr-1',
          size === 'sm' ? 'h-2.5 w-2.5' : 
          size === 'md' ? 'h-3 w-3' : 
          'h-4 w-4'
        )} />;
      case 'processing':
        return <Clock className={cn(
          'mr-1',
          size === 'sm' ? 'h-2.5 w-2.5' : 
          size === 'md' ? 'h-3 w-3' : 
          'h-4 w-4'
        )} />;
      default:
        return null;
    }
  };

  const getStyles = () => {
    const baseStyles = cn(
      'inline-flex items-center font-medium',
      size === 'sm' ? 'text-[10px] py-0.5 px-1.5' : 
      size === 'md' ? 'text-xs py-0.5 px-2' : 
      'text-sm py-1 px-2.5'
    );

    // Colors that work in both light and dark mode
    switch (type) {
      case 'risk':
        if (status === 'LOW') return cn(baseStyles, 'bg-green-100/90 text-green-800 dark:bg-green-900/30 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50 border-green-200 dark:border-green-800/50');
        if (status === 'MEDIUM') return cn(baseStyles, 'bg-amber-100/90 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/50 border-amber-200 dark:border-amber-800/50');
        return cn(baseStyles, 'bg-red-100/90 text-red-800 dark:bg-red-900/30 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50 border-red-200 dark:border-red-800/50');
      
      case 'stage':
        if (status === 'COMPLETED') return cn(baseStyles, 'bg-blue-100/90 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/50 border-blue-200 dark:border-blue-800/50');
        if (status === 'IN_PROGRESS') return cn(baseStyles, 'bg-amber-100/90 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/50 border-amber-200 dark:border-amber-800/50');
        if (status === 'SKIPPED') return cn(baseStyles, 'bg-gray-100/90 text-gray-800 dark:bg-gray-800/50 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800/70 border-gray-200 dark:border-gray-700/50');
        if (status === 'FAILED') return cn(baseStyles, 'bg-red-100/90 text-red-800 dark:bg-red-900/30 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50 border-red-200 dark:border-red-800/50');
        return cn(baseStyles, 'bg-gray-100/90 text-gray-700 dark:bg-gray-800/40 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800/60 border-gray-200 dark:border-gray-700/50');
      
      case 'score':
        if (parseInt(status) >= 80) return cn(baseStyles, 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 border-emerald-200 dark:border-emerald-800/50');
        if (parseInt(status) >= 60) return cn(baseStyles, 'bg-amber-100/90 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/50 border-amber-200 dark:border-amber-800/50');
        return cn(baseStyles, 'bg-red-100/90 text-red-800 dark:bg-red-900/30 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50 border-red-200 dark:border-red-800/50');
      
      case 'processing':
        return cn(baseStyles, 'bg-blue-100/90 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/50 border-blue-200 dark:border-blue-800/50');
        
      default:
        return baseStyles;
    }
  };

  const formatStatus = (inputStatus: string) => {
    // Convert SNAKE_CASE to Title Case
    if (inputStatus.includes('_')) {
      return inputStatus
        .toLowerCase()
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    }
    
    // Just capitalize normal strings
    return inputStatus.charAt(0) + inputStatus.substring(1).toLowerCase();
  };

  const displayStatus = formatStatus(status);

  const badge = (
    <Badge 
      className={getStyles()}
      variant="outline"
    >
      {getIcon()}
      {displayStatus}
    </Badge>
  );

  // If tooltip text is provided, wrap in tooltip
  if (tooltipText) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {badge}
          </TooltipTrigger>
          <TooltipContent>
            <p>{tooltipText}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return badge;
}
