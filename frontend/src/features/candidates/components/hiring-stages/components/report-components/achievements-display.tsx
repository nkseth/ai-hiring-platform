'use client';

import { cn } from '@/lib/utils';

interface AchievementsDisplayProps {
  achievements: Array<{
    title: string;
    date?: string;
    description?: string;
  }>;
  className?: string;
}

export function AchievementsDisplay({ achievements, className }: AchievementsDisplayProps) {
  return (
    <div className={cn('space-y-3', className)}>
      {achievements.map((achievement, index) => (
        <div key={index} className="p-3 bg-slate-50/80 dark:bg-slate-900/50 rounded-md hover:shadow-sm transition-all duration-200">
          <div className="text-sm font-medium">{achievement.title}</div>
          {achievement.date && achievement.date !== 'Not specified' && (
            <div className="text-xs text-muted-foreground">{achievement.date}</div>
          )}
          {achievement.description && (
            <p className="text-xs text-muted-foreground mt-1">{achievement.description}</p>
          )}
        </div>
      ))}
    </div>
  );
}
