'use client';

import { Badge } from '@/components/ui/badge';

interface Skill {
  name: string;
  tags?: string[];
  description?: string;
}

interface SkillDisplayProps {
  skills: Skill[];
  compact?: boolean;
}

export function SkillDisplay({ skills, compact = false }: SkillDisplayProps) {
  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {skills.map((skill, index) => (
          <Badge 
            key={index} 
            variant="outline" 
            className="bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800"
          >
            {skill.name}
          </Badge>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {skills.map((skill, index) => (
        <div 
          key={index} 
          className="p-2 bg-blue-50/50 dark:bg-blue-950/20 rounded-md border border-blue-100 dark:border-blue-900"
        >
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700">
              {skill.name}
            </Badge>
            {skill.tags && skill.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {skill.tags.map((tag, tagIndex) => (
                  <span 
                    key={tagIndex} 
                    className="text-[10px] px-1.5 py-0.5 rounded-sm bg-blue-50 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          {skill.description && (
            <p className="text-xs text-slate-600 dark:text-slate-300">{skill.description}</p>
          )}
        </div>
      ))}
    </div>
  );
}
