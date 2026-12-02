'use client';

import { BarChart4, CheckCircle2, Star } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/components/providers/i18n-provider';

interface SourcingAnalysisProps {
  processedData: Record<string, any>;
  getScoreColor: (score: number) => string;
}

export function SourcingAttemptAnalysis({
  processedData,
  getScoreColor
}: SourcingAnalysisProps) {
  const { t } = useTranslation();
  
  if (!processedData) return null;

  return (
    <div className="mt-3 pt-3 border-t border-border space-y-4">
      <div className="flex items-center justify-between">
        <h6 className="text-xs font-medium flex items-center gap-1">
          <BarChart4 className="h-3 w-3" />
          {t('candidateReports.attemptDetails.resumeAnalysisResults')}
        </h6>
      </div>
      
      {processedData.jobFitScore && (
        <div>
          <div className='flex items-center justify-between mb-1'>
            <span className='text-xs font-medium'>{t('candidateReports.sourcingAnalysis.jobFitScore')}</span>
            <span className={`text-xs font-semibold ${getScoreColor(processedData.jobFitScore)}`}>
              {processedData.jobFitScore}%
            </span>
          </div>
          <Progress 
            value={processedData.jobFitScore} 
            className="h-1.5" 
            style={{
              background: processedData.jobFitScore >= 75 
                ? 'linear-gradient(90deg, #10b981, #34d399)' 
                : processedData.jobFitScore >= 50 
                  ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                  : 'linear-gradient(90deg, #ef4444, #f87171)'
            }}
          />
        </div>
      )}
      
      {processedData.scoreBreakdown && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
          {processedData.scoreBreakdown.skillsMatch !== undefined && (
            <div className='flex flex-col'>
              <span className='text-[10px] text-muted-foreground'>
                {t('candidateReports.sourcingAnalysis.skillsMatch')}
              </span>
              <div className='flex items-center gap-1'>
                <Progress
                  value={processedData.scoreBreakdown.skillsMatch}
                  className='h-1'
                />
                <span className='text-[10px] font-medium'>
                  {processedData.scoreBreakdown.skillsMatch}%
                </span>
              </div>
            </div>
          )}
          
          {processedData.scoreBreakdown.educationMatch !== undefined && (
            <div className='flex flex-col'>
              <span className='text-[10px] text-muted-foreground'>
                {t('candidateReports.sourcingAnalysis.educationMatch')}
              </span>
              <div className='flex items-center gap-1'>
                <Progress
                  value={processedData.scoreBreakdown.educationMatch}
                  className='h-1'
                />
                <span className='text-[10px] font-medium'>
                  {processedData.scoreBreakdown.educationMatch}%
                </span>
              </div>
            </div>
          )}
          
          {processedData.scoreBreakdown.experienceMatch !== undefined && (
            <div className='flex flex-col'>
              <span className='text-[10px] text-muted-foreground'>
                {t('candidateReports.sourcingAnalysis.experienceMatch')}
              </span>
              <div className='flex items-center gap-1'>
                <Progress
                  value={processedData.scoreBreakdown.experienceMatch}
                  className='h-1'
                />
                <span className='text-[10px] font-medium'>
                  {processedData.scoreBreakdown.experienceMatch}%
                </span>
              </div>
            </div>
          )}
        </div>
      )}
      
      {processedData.jobFitReason && (
        <div className="space-y-1 text-[10px] bg-muted p-2 rounded mt-1">
          <span className="font-medium">{t('candidateReports.sourcingAnalysis.jobFitAnalysis')}</span>
          <p className="text-muted-foreground leading-normal">
            {processedData.jobFitReason}
          </p>
        </div>
      )}
      
      {processedData.candidateData?.skills && (
        <div className="space-y-1 mt-2">
          <span className="text-[10px] font-medium">{t('candidateReports.sourcingAnalysis.skills')}</span>
          <div className="flex flex-wrap gap-1">
            {processedData.candidateData.skills.split(',').map(
              (skill: string, index: number) => (
                <Badge
                  key={index}
                  variant='outline'
                  className='bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-[10px] px-2 py-0'
                >
                  {skill.trim()}
                </Badge>
              )
            )}
          </div>
        </div>
      )}
      
      {processedData.candidateData?.keyPoints?.length > 0 && (
        <div className="space-y-1 mt-2">
          <span className="text-[10px] font-medium">{t('candidateReports.sourcingAnalysis.keyPoints')}</span>
          <ul className="list-disc pl-4 space-y-0.5">
            {processedData.candidateData.keyPoints.map(
              (point: string, index: number) => (
                <li key={index} className="text-[10px] text-muted-foreground">
                  {point}
                </li>
              )
            )}
          </ul>
        </div>
      )}
      
      {processedData.candidateData?.riskStatus && (
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-medium">{t('candidateReports.sourcingAnalysis.riskStatus')}</span>
          <Badge
            className={
              processedData.candidateData.riskStatus === 'LOW'
                ? 'bg-green-500 text-[10px] px-2 py-0'
                : processedData.candidateData.riskStatus === 'MEDIUM'
                  ? 'bg-amber-500 text-[10px] px-2 py-0'
                  : 'bg-red-500 text-[10px] px-2 py-0'
            }
          >
            {t(`candidateReports.sourcingAnalysis.riskLevels.${processedData.candidateData.riskStatus}`) || processedData.candidateData.riskStatus}
          </Badge>
        </div>
      )}
    </div>
  );
}
