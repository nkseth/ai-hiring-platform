'use client';

import { useLocaleRouter } from '@/hooks/use-locale-router';
import { MapPin, Zap, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StatusBadge } from '../../status-badge';

interface JobInfoCellProps {
  jobId: number;
  jobFitScore: number | null;
}

export function JobInfoCell({ jobId, jobFitScore }: JobInfoCellProps) {
  const router = useLocaleRouter();
  
  const handleJobClick = () => {
    router.push(`/dashboard/jobs/${jobId}`);
  };
  
  const getFitLabel = () => {
    if (!jobFitScore) return null;
    
    if (jobFitScore >= 80) return 'Strong fit';
    if (jobFitScore >= 60) return 'Good fit';
    return 'Review fit';
  };
  
  return (
    <div className='flex flex-col gap-2 py-2'>
  
      
      {jobFitScore !== null && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
              <span className="text-xs text-muted-foreground">Job Fit</span>
            </div>
            <div>
              <StatusBadge 
                status={String(jobFitScore)} 
                type="score" 
                tooltipText={`${jobFitScore}% job compatibility score`} 
                size="sm"
              />
            </div>
          </div>
          
          <div className="w-full">
            <div className="flex items-center gap-1.5">
              <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div 
                  className={cn(
                    "h-full rounded-full transition-all duration-500 ease-out",
                    jobFitScore >= 80 ? "bg-emerald-500" : 
                    jobFitScore >= 60 ? "bg-amber-500" : 
                    "bg-red-500"
                  )}
                  style={{ width: `${jobFitScore}%` }} 
                />
              </div>
            </div>
            
            <div className="flex justify-between items-center mt-0.5">
              <span className="text-xs text-muted-foreground">
                {getFitLabel()}
              </span>
              <span className={cn(
                "text-xs font-medium",
                jobFitScore >= 80 ? "text-emerald-600 dark:text-emerald-400" : 
                jobFitScore >= 60 ? "text-amber-600 dark:text-amber-400" : 
                "text-red-600 dark:text-red-400"
              )}>
                {jobFitScore}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
