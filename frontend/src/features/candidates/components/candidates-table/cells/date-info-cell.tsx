'use client';

import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface DateInfoCellProps {
  date: string;
}

export function DateInfoCell({ date }: DateInfoCellProps) {
  const dateObject = new Date(date);
  
  const formattedDate = dateObject.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
  
  // Calculate how long ago (reset time to midnight for accurate day comparison)
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const appliedDay = new Date(dateObject.getFullYear(), dateObject.getMonth(), dateObject.getDate());
  
  const diffInDays = Math.floor((today.getTime() - appliedDay.getTime()) / (1000 * 60 * 60 * 24));
  
  const getTimeAgo = () => {
    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays > 1 && diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays >= 7 && diffInDays < 30) return `${Math.floor(diffInDays / 7)} week${Math.floor(diffInDays / 7) > 1 ? 's' : ''} ago`;
    if (diffInDays >= 30 && diffInDays < 365) return `${Math.floor(diffInDays / 30)} month${Math.floor(diffInDays / 30) > 1 ? 's' : ''} ago`;
    if (diffInDays >= 365) return `${Math.floor(diffInDays / 365)} year${Math.floor(diffInDays / 365) > 1 ? 's' : ''} ago`;
    return formattedDate;
  };

  // Full date for tooltip
  const fullDate = dateObject.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2 py-2 cursor-default">
            <div className={cn(
              "flex items-center justify-center h-8 w-8 rounded-full",
              diffInDays <= 7 ? "bg-blue-100/70 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
              "bg-gray-100/70 text-gray-700 dark:bg-gray-800/50 dark:text-gray-400"
            )}>
              <Calendar className="h-4 w-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium">{formattedDate}</span>
              <span className="text-xs text-muted-foreground">{getTimeAgo()}</span>
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-sm">
            <p>Applied on {fullDate}</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
