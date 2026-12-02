'use client';

import { Badge } from '@/components/ui/badge';
import { Calendar, GraduationCap } from 'lucide-react';

interface Education {
  institution: string;
  study_type: string;
  area?: string;
  start_date?: string;
  end_date?: string;
  gpa?: string;
}

interface EducationDisplayProps {
  educationList: Education[];
}

export function EducationDisplay({ educationList }: EducationDisplayProps) {
  // Format date to be more human-readable
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '';
    if (dateString === 'present' || dateString === 'Present') return 'Present';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
    } catch (e) {
      return dateString; // If date parsing fails, return the original string
    }
  };

  return (
    <div className="space-y-4">
      {educationList.map((edu, index) => (
        <div 
          key={index} 
          className="p-3 bg-green-50/50 dark:bg-green-950/20 rounded-md border border-green-100 dark:border-green-900/50"
        >
          <div className="flex items-center gap-2 mb-2">
            <GraduationCap className="h-4 w-4 text-green-700 dark:text-green-400" />
            <h4 className="font-medium text-green-800 dark:text-green-300">
              {edu.study_type}
              {edu.area && <span className="font-normal text-green-600 dark:text-green-400"> in {edu.area}</span>}
            </h4>
          </div>
          
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{edu.institution}</div>
          
          {(edu.start_date || edu.end_date) && (
            <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Calendar className="h-3 w-3" />
              {edu.start_date && formatDate(edu.start_date)}
              {edu.start_date && edu.end_date && ' - '}
              {edu.end_date && formatDate(edu.end_date)}
            </div>
          )}
          
          {edu.gpa && (
            <div className="mt-1.5">
              <Badge variant="secondary" className="text-xs">
                GPA: {edu.gpa}
              </Badge>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
