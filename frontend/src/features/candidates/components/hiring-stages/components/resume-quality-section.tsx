'use client';

import { FileText, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useTranslation } from '@/components/providers/i18n-provider';

interface ResumeQuality {
  layout_quality: 'Excellent' | 'Good' | 'Average' | 'Poor';
  grammar_errors: 'None' | 'Minor' | 'Moderate' | 'Numerous';
  is_tailored_to_job: boolean;
  quantified_impact_present: boolean;
  length_appropriateness: 'Appropriate' | 'Too Long' | 'Too Brief';
}

interface ResumeQualitySectionProps {
  resumeQuality: ResumeQuality;
}

const getQualityScore = (quality: string) => {
  switch (quality) {
    case 'Excellent': return 95;
    case 'Good': return 80;
    case 'Average': return 60;
    case 'Poor': return 30;
    default: return 50;
  }
};

const getGrammarScore = (errors: string) => {
  switch (errors) {
    case 'None': return 100;
    case 'Minor': return 85;
    case 'Moderate': return 60;
    case 'Numerous': return 30;
    default: return 50;
  }
};

const getQualityColor = (score: number) => {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 60) return 'text-amber-600';
  return 'text-red-500';
};

const getQualityIcon = (score: number) => {
  if (score >= 80) return CheckCircle2;
  if (score >= 60) return AlertCircle;
  return XCircle;
};

export function ResumeQualitySection({ resumeQuality }: ResumeQualitySectionProps) {
  const { t } = useTranslation();
  
  if (!resumeQuality || Object.keys(resumeQuality).length === 0) return null;

  const layoutScore = getQualityScore(resumeQuality.layout_quality);
  const grammarScore = getGrammarScore(resumeQuality.grammar_errors);
  const overallScore = Math.round(
    (layoutScore + grammarScore + 
     (resumeQuality.is_tailored_to_job ? 100 : 50) + 
     (resumeQuality.quantified_impact_present ? 100 : 50) +
     (resumeQuality.length_appropriateness === 'Appropriate' ? 100 : 60)) / 5
  );

  const OverallIcon = getQualityIcon(overallScore);

  return (
    <Card className="border border-slate-200 dark:border-slate-700">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          {t('hiringStages.resumeQuality.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Overall Score */}
          <div className="bg-muted/50 border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <OverallIcon className={`h-5 w-5 ${getQualityColor(overallScore)}`} />
                <span className="font-medium text-foreground">{t('hiringStages.resumeQuality.overallQuality')}</span>
              </div>
              <span className={`text-lg font-bold ${getQualityColor(overallScore)}`}>
                {overallScore}%
              </span>
            </div>
            <Progress value={overallScore} className="h-2" />
          </div>

          {/* Detailed Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Layout Quality */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">{t('hiringStages.resumeQuality.metrics.layoutQuality')}</span>
                <Badge 
                  variant="outline" 
                  className={`${
                    resumeQuality.layout_quality === 'Excellent' || resumeQuality.layout_quality === 'Good'
                      ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700'
                      : resumeQuality.layout_quality === 'Average'
                      ? 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700'
                      : 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700'
                  }`}
                >
                  {resumeQuality.layout_quality}
                </Badge>
              </div>
              <Progress value={layoutScore} className="h-2" />
            </div>

            {/* Grammar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">{t('hiringStages.resumeQuality.metrics.grammarSpelling')}</span>
                <Badge 
                  variant="outline" 
                  className={`${
                    resumeQuality.grammar_errors === 'None' || resumeQuality.grammar_errors === 'Minor'
                      ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700'
                      : resumeQuality.grammar_errors === 'Moderate'
                      ? 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700'
                      : 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700'
                  }`}
                >
                  {resumeQuality.grammar_errors} errors
                </Badge>
              </div>
              <Progress value={grammarScore} className="h-2" />
            </div>
          </div>

          {/* Boolean Indicators */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`flex items-center gap-2 p-3 rounded-lg border ${
              resumeQuality.is_tailored_to_job 
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-700' 
                : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-700'
            }`}>
              {resumeQuality.is_tailored_to_job ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
              <span className={`text-sm font-medium ${
                resumeQuality.is_tailored_to_job ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'
              }`}>
                {resumeQuality.is_tailored_to_job ? 'Tailored to Job' : 'Generic Resume'}
              </span>
            </div>

            <div className={`flex items-center gap-2 p-3 rounded-lg border ${
              resumeQuality.quantified_impact_present 
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-700' 
                : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-700'
            }`}>
              {resumeQuality.quantified_impact_present ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600" />
              )}
              <span className={`text-sm font-medium ${
                resumeQuality.quantified_impact_present ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
              }`}>
                {resumeQuality.quantified_impact_present ? t('hiringStages.resumeQuality.indicators.hasImpact') : t('hiringStages.resumeQuality.indicators.noImpact')}
              </span>
            </div>

            <div className={`flex items-center gap-2 p-3 rounded-lg border ${
              resumeQuality.length_appropriateness === 'Appropriate'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-700' 
                : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-700'
            }`}>
              {resumeQuality.length_appropriateness === 'Appropriate' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600" />
              )}
              <span className={`text-sm font-medium ${
                resumeQuality.length_appropriateness === 'Appropriate' ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
              }`}>
                {resumeQuality.length_appropriateness} Length
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
