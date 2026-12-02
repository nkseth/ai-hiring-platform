'use client';

import { cn } from '@/lib/utils';

interface ExperienceDisplayProps {
  experiences: Array<{
    company: string;
    position: string;
    startDate?: string;
    endDate?: string;
    summary?: string;
    highlights?: string[];
  }>;
  className?: string;
}

export function ExperienceDisplay({ experiences, className }: ExperienceDisplayProps) {
  return (
    <div className={cn('space-y-3', className)}>
      {experiences.map((exp, index) => (
        <div key={index} className="p-3 bg-slate-50/80 dark:bg-slate-900/50 rounded-md hover:shadow-sm transition-all duration-200">
          <div className="text-sm font-medium">{exp.position}</div>
          <div className="text-sm text-muted-foreground">{exp.company}</div>
          {(exp.startDate || exp.endDate) && (
            <div className="text-xs text-muted-foreground">
              {exp.startDate || 'Unknown'} - {exp.endDate || 'Present'}
            </div>
          )}
          {exp.summary && (
            <p className="text-xs text-muted-foreground mt-2">{exp.summary}</p>
          )}
          {exp.highlights && exp.highlights.length > 0 && (
            <div className="mt-2 space-y-1">
              <div className="text-xs font-medium">Highlights:</div>
              <ul className="text-xs text-muted-foreground list-disc pl-4 space-y-1">
                {exp.highlights.map((highlight, idx) => (
                  <li key={idx}>{highlight}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
