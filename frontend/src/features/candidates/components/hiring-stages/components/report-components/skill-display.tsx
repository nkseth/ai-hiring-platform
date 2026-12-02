'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface SkillDisplayProps {
  skills: Array<{
    name: string;
    description?: string;
    level?: string;
    match?: boolean;
  }>;
  className?: string;
}

export function SkillDisplay({ skills, className }: SkillDisplayProps) {
  return (
    <div className={cn('space-y-3', className)}>
      {skills.map((skill, index) => (
        <div key={index} className="p-3 bg-slate-50/80 dark:bg-slate-900/50 rounded-md hover:shadow-sm transition-all duration-200">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant='outline' className='bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'>
              {skill.name}
            </Badge>
            {skill.level && (
              <Badge variant="secondary" className="text-xs">
                {skill.level}
              </Badge>
            )}
            {skill.match !== undefined && (
              <Badge className={skill.match ? 'bg-emerald-500' : 'bg-slate-500'}>
                {skill.match ? 'MATCH' : 'NO MATCH'}
              </Badge>
            )}
          </div>
          {skill.description && (
            <p className="text-xs text-muted-foreground">{skill.description}</p>
          )}
        </div>
      ))}
    </div>
  );
}
