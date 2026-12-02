'use client';

import { Briefcase, TrendingUp, AlertTriangle, Building } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/components/providers/i18n-provider';

interface CareerSummary {
  total_work_experience_years: number;
  total_employment_gap_months: number;
  has_unexplained_gaps: boolean;
  number_of_job_changes_last_5_years: number;
  industry_changes_count: number;
  industries_worked_in: string[];
}

interface CareerSummarySectionProps {
  careerSummary: CareerSummary;
}

export function CareerSummarySection({ careerSummary }: CareerSummarySectionProps) {
  const { t } = useTranslation();
  
  if (!careerSummary || Object.keys(careerSummary).length === 0) return null;

  const getStabilityColor = (changes: number) => {
    if (changes <= 2) return 'text-emerald-600';
    if (changes <= 4) return 'text-amber-600';
    return 'text-red-500';
  };

  const getGapSeverity = (months: number, hasUnexplained: boolean) => {
    if (hasUnexplained || months > 12) return 'high';
    if (months > 6) return 'medium';
    return 'low';
  };

  const gapSeverity = getGapSeverity(careerSummary.total_employment_gap_months, careerSummary.has_unexplained_gaps);

  return (
    <Card className="border border-slate-200 dark:border-slate-700">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-indigo-600" />
          {t('candidateReports.careerSummary.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {/* Total Experience */}
          <div className="bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <Briefcase className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">{t('candidateReports.careerSummary.totalExperience')}</p>
                <p className="text-xl font-bold text-foreground">
                  {careerSummary.total_work_experience_years} {t('candidateReports.careerSummary.years')}
                </p>
              </div>
            </div>
          </div>

          {/* Job Stability */}
          <div className="bg-muted/50 border border-border rounded-lg p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className={`h-8 w-8 ${getStabilityColor(careerSummary.number_of_job_changes_last_5_years)}`} />
              <div>
                <p className="text-sm text-muted-foreground">{t('candidateReports.careerSummary.jobChanges')}</p>
                <p className={`text-xl font-bold ${getStabilityColor(careerSummary.number_of_job_changes_last_5_years)}`}>
                  {careerSummary.number_of_job_changes_last_5_years}
                </p>
              </div>
            </div>
          </div>

          {/* Employment Gaps */}
          <div className={`border rounded-lg p-4 ${
            gapSeverity === 'high' 
              ? 'bg-red-50 dark:bg-red-950/50 border-red-100 dark:border-red-800' 
              : gapSeverity === 'medium'
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-100 dark:border-amber-800'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-100 dark:border-emerald-800'
          }`}>
            <div className="flex items-center gap-3">
              <AlertTriangle className={`h-8 w-8 ${
                gapSeverity === 'high' ? 'text-red-600' : 
                gapSeverity === 'medium' ? 'text-amber-600' : 'text-emerald-600'
              }`} />
              <div>
                <p className="text-sm text-muted-foreground">{t('candidateReports.careerSummary.employmentGaps')}</p>
                <p className={`text-xl font-bold ${
                  gapSeverity === 'high' ? 'text-red-600' : 
                  gapSeverity === 'medium' ? 'text-amber-600' : 'text-emerald-600'
                }`}>
                  {careerSummary.total_employment_gap_months} {t('candidateReports.careerSummary.months')}
                </p>
                {careerSummary.has_unexplained_gaps && (
                  <Badge variant="outline" className="mt-1 text-xs bg-red-100 text-red-700 border-red-200 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700">
                    {t('candidateReports.careerSummary.unexplainedGaps')}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Industry Experience */}
        {careerSummary.industries_worked_in && careerSummary.industries_worked_in.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Building className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">
                {t('candidateReports.careerSummary.industriesWorkedIn').replace('{{count}}', careerSummary.industries_worked_in.length.toString())}
              </span>
              {careerSummary.industry_changes_count > 0 && (
                <Badge variant="outline" className="text-xs">
                  {t('candidateReports.careerSummary.industryChanges').replace('{{count}}', careerSummary.industry_changes_count.toString())}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {careerSummary.industries_worked_in.map((industry, index) => (
                <Badge 
                  key={index} 
                  variant="outline" 
                  className="bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-700"
                >
                  {industry}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
