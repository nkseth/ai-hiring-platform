'use client';

import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/components/providers/i18n-provider';

interface Language {
  name: string;
  level?: string;
}

interface LanguageDisplayProps {
  languages: Language[];
}

export function LanguageDisplay({ languages }: LanguageDisplayProps) {
  const { t } = useTranslation();
  
  const getLevelColor = (level?: string) => {
    if (!level) return '';
    
    const normalizedLevel = level.toLowerCase();
    
    if (normalizedLevel.includes('native') || normalizedLevel.includes('fluent')) {
      return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
    }
    
    if (normalizedLevel.includes('advanced') || normalizedLevel.includes('proficient')) {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300';
    }
    
    if (normalizedLevel.includes('intermediate')) {
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300';
    }
    
    if (normalizedLevel.includes('basic') || normalizedLevel.includes('beginner')) {
      return 'bg-slate-100 text-slate-800 dark:bg-slate-900/50 dark:text-slate-300';
    }
    
    return 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300';
  };

  return (
    <div className="flex flex-wrap gap-2">
      {languages.map((lang, index) => (
        <Badge
          key={index}
          variant="outline"
          className={getLevelColor(lang.level) || 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300'}
        >
          {lang.name}
          {lang.level && ` (${lang.level})`}
        </Badge>
      ))}
      
      {languages.length === 0 && (
        <Badge variant="outline" className="text-slate-500 dark:text-slate-400">
          {t('hiringStages.languageDisplay.noLanguageInfo')}
        </Badge>
      )}
    </div>
  );
}
