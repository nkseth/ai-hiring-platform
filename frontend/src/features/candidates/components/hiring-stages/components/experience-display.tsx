'use client';

import { Badge } from '@/components/ui/badge';
import { Briefcase, Calendar, MapPin } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

interface Experience {
  company?: string;
  position?: string;
  startDate?: string;
  endDate?: string;
  summary?: string;
  location?: string;
  highlights?: string[];
}

interface ExperienceDisplayProps {
  experiences: Experience[];
}

export function ExperienceDisplay({ experiences }: ExperienceDisplayProps) {
  const { t } = useTranslation();
  
  // Format date to be more human-readable
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '';
    if (dateString === 'present' || dateString === 'Present') return t('candidateReports.experience.present');
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
    } catch (e) {
      return dateString; // If date parsing fails, return the original string
    }
  };

  return (
    <div className="space-y-4">
      {experiences.map((exp, index) => (
        <div 
          key={index} 
          className="p-3 bg-slate-50/70 dark:bg-slate-900/50 rounded-md border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center gap-2 mb-2">
            <Briefcase className="h-4 w-4 text-slate-700 dark:text-slate-400" />
            <h4 className="font-medium text-slate-800 dark:text-slate-200">
              {exp.position || t('candidateReports.experience.positionNotSpecified')}
            </h4>
          </div>
          
          {exp.company && (
            <div className="text-sm font-medium text-slate-700 dark:text-slate-300">{exp.company}</div>
          )}
          
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {(exp.startDate || exp.endDate) && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Calendar className="h-3 w-3" />
                {exp.startDate && formatDate(exp.startDate)}
                {exp.startDate && exp.endDate && ' - '}
                {exp.endDate && formatDate(exp.endDate)}
              </div>
            )}
            
            {exp.location && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <MapPin className="h-3 w-3" />
                {exp.location}
              </div>
            )}
          </div>
          
          {exp.summary && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {exp.summary}
            </p>
          )}
          
          {exp.highlights && exp.highlights.length > 0 && (
            <div className="mt-2">
              <ul className="list-disc text-xs text-slate-600 dark:text-slate-300 pl-4 space-y-1">
                {exp.highlights.map((highlight, idx) => (
                  <li key={idx}>{highlight}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
      
      {experiences.length === 0 && (
        <div className="flex justify-center p-4">
          <Badge variant="outline" className="text-slate-500 dark:text-slate-400">
            {t('candidateReports.experience.noExperienceAvailable')}
          </Badge>
        </div>
      )}
    </div>
  );
}
