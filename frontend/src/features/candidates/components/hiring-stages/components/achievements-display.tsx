'use client';

import { Award, Calendar } from 'lucide-react';

interface Achievement {
  title: string;
  date?: string;
  description?: string;
}

interface AchievementsDisplayProps {
  achievements: Achievement[];
}

export function AchievementsDisplay({ achievements }: AchievementsDisplayProps) {
  return (
    <div className="space-y-3">
      {achievements.map((achievement, index) => (
        <div 
          key={index} 
          className="p-3 bg-amber-50/50 dark:bg-amber-950/20 rounded-md border border-amber-100 dark:border-amber-900/50"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h4 className="font-medium text-amber-800 dark:text-amber-300">
              {achievement.title}
            </h4>
          </div>
          
          {achievement.date && achievement.date !== 'Not specified' && (
            <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Calendar className="h-3 w-3" />
              {achievement.date}
            </div>
          )}
          
          {achievement.description && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {achievement.description}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
