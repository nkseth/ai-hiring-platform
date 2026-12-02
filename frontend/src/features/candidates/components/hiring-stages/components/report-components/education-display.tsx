'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface EducationDisplayProps {
  education: Array<{
    institution: string;
    area?: string;
    study_type?: string;
    start_date?: string;
    end_date?: string;
    gpa?: string;
    summary?: string;
  }>;
  className?: string;
}

export function EducationDisplay({ education, className }: EducationDisplayProps) {
  return (
    <div className={cn('space-y-3', className)}>
      {education.map((edu, index) => (
        <div key={index} className="p-3 bg-slate-50/80 dark:bg-slate-900/50 rounded-md hover:shadow-sm transition-all duration-200">
          <div className="flex items-center gap-2 mb-1">
            {edu.study_type && (
              <Badge variant='outline' className='bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300'>
                {edu.study_type}
              </Badge>
            )}
            {edu.area && (
              <span className="text-xs text-muted-foreground">in {edu.area}</span>
            )}
          </div>
          <div className="text-sm font-medium">{edu.institution}</div>
          {(edu.start_date || edu.end_date) && (
            <div className="text-xs text-muted-foreground">
              {edu.start_date || 'Unknown'} - {edu.end_date || 'Present'}
            </div>
          )}
          {edu.gpa && (
            <div className="text-xs text-muted-foreground">GPA: {edu.gpa}</div>
          )}
          {edu.summary && (
            <p className="text-xs text-muted-foreground mt-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              {edu.summary}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
