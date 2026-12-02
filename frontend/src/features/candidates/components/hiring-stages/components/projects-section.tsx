'use client';

import { Code, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/components/providers/i18n-provider';

interface Project {
  title: string;
  description: string;
  relevance_to_job: 'High' | 'Medium' | 'Low';
  is_personal_project: boolean;
}

interface ProjectsSectionProps {
  projects: Project[];
}

const getRelevanceBadgeStyle = (relevance: string) => {
  switch (relevance) {
    case 'High':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700';
    case 'Medium':
      return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700';
    case 'Low':
      return 'bg-muted text-muted-foreground border-border';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
};

export function ProjectsSection({ projects }: ProjectsSectionProps) {
  const { t } = useTranslation();
  
  if (!projects || projects.length === 0) return null;

  return (
    <Card className="border border-slate-200 dark:border-slate-700">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Code className="h-5 w-5 text-purple-600" />
          {t('candidateReports.projects.title').replace('{{count}}', projects.length.toString())}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {projects.map((project, index) => (
            <div 
              key={index} 
              className="border border-border rounded-lg p-4 bg-muted/50"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
                    {project.is_personal_project ? (
                      <User className="h-5 w-5 text-white" />
                    ) : (
                      <Code className="h-5 w-5 text-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-foreground">
                      {project.title}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge 
                        variant="outline" 
                        className={getRelevanceBadgeStyle(project.relevance_to_job)}
                      >
                        {t(`candidateReports.projects.relevance.${project.relevance_to_job}`) || `${project.relevance_to_job} Relevance`}
                      </Badge>
                      {project.is_personal_project && (
                        <Badge 
                          variant="outline" 
                          className="bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-700"
                        >
                          {t('candidateReports.projects.personalProject')}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              
              {project.description && (
                <div className="bg-card border border-border rounded-lg p-3 mt-3">
                  <p className="text-sm text-foreground leading-relaxed">
                    {project.description}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
