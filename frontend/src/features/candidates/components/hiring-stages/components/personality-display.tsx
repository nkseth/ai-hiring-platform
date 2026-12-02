'use client';

import { Badge } from '@/components/ui/badge';
import { Brain } from 'lucide-react';

interface PersonalityJobFit {
  personality_description?: string;
  personality_type?: string;
  secondary_alignment?: string;
  candidate_traits?: Record<string, boolean>;
  intelligence_types?: Record<string, boolean>;
  tags?: string[];
}

interface PersonalityDisplayProps {
  personalityData: PersonalityJobFit;
}

export function PersonalityDisplay({ personalityData }: PersonalityDisplayProps) {
  const traitCategories = {
    candidate_traits: {
      title: 'Personality Traits',
      items: personalityData.candidate_traits || {},
      colorClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800'
    },
    intelligence_types: {
      title: 'Intelligence Types',
      items: personalityData.intelligence_types || {},
      colorClass: 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800'
    }
  };

  // Helper function to format trait names for display (capitalize, replace underscore with space)
  const formatTraitName = (trait: string) => {
    return trait
      .replace(/_/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  return (
    <div className="space-y-4">
      {/* Personality Description */}
      {personalityData.personality_description && (
        <div className="p-3 bg-slate-50/70 dark:bg-slate-900/50 rounded-md border border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {personalityData.personality_description}
          </p>
        </div>
      )}
      
      {/* Personality Type */}
      {personalityData.personality_type && (
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <div className="text-sm font-medium">
            {personalityData.personality_type}
            {personalityData.secondary_alignment && (
              <span className="font-normal text-muted-foreground"> with {personalityData.secondary_alignment} alignment</span>
            )}
          </div>
        </div>
      )}
      
      {/* Traits and Intelligence Types */}
      {Object.entries(traitCategories).map(([key, category]) => (
        Object.keys(category.items).filter(trait => category.items[trait]).length > 0 && (
          <div key={key} className="space-y-2">
            <h5 className="text-xs font-medium">{category.title}:</h5>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(category.items)
                .filter(([, value]) => value)
                .map(([trait]) => (
                  <Badge 
                    key={trait} 
                    variant="outline"
                    className={category.colorClass}
                  >
                    {formatTraitName(trait)}
                  </Badge>
                ))
              }
            </div>
          </div>
        )
      ))}
      
      {/* Tags */}
      {personalityData.tags && personalityData.tags.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-xs font-medium">Tags:</h5>
          <div className="flex flex-wrap gap-1.5">
            {personalityData.tags.map((tag, index) => (
              <Badge 
                key={index}
                variant="outline"
                className="bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700"
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
