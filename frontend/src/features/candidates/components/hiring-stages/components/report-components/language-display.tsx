'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface LanguageDisplayProps {
  languages: Array<{
    name: string;
    level?: string;
    fluency?: string;
  }>;
  className?: string;
}

export function LanguageDisplay({ languages, className }: LanguageDisplayProps) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {languages.map((lang, index) => {
        const displayLevel = lang.level || lang.fluency;
        
        return (
          <Badge
            key={index}
            variant='outline'
            className='bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300 py-1 px-3 rounded-full'
          >
            {lang.name}
            {displayLevel && ` (${displayLevel})`}
          </Badge>
        );
      })}
    </div>
  );
}
