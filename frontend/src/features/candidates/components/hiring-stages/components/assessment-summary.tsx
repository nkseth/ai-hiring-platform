'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Brain,
  Clock,
  Target,
  Award,
  Calendar,
  User,
  CheckCircle2,
  AlertTriangle,
  Download,
  FileText,
  TrendingUp,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getCandidateAssessmentResult } from '@/lib/actions/candidate-result';
import { toast } from 'sonner';
import { useTranslation } from '@/components/providers/i18n-provider';

interface AssessmentSummaryProps {
  data: Record<string, any>; // Accept flexible data structure from API
  assessmentId?: number; // Required for downloading assessment results
  candidateId?: number; // Required for downloading assessment results
}

const StatusBadge = ({ status, className, t }: { status: number; className?: string; t: (key: string) => string }) => {
  const getStatusInfo = (status: number) => {
    switch (status) {
      case 1:
        return { label: t('candidateReports.assessmentSummary.status.PASSED'), color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' };
      case 2:
        return { label: t('candidateReports.assessmentSummary.status.FAILED'), color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' };
      case 3:
        return { label: t('candidateReports.assessmentSummary.status.IN_PROGRESS'), color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' };
      case 4:
        return { label: t('candidateReports.assessmentSummary.status.COMPLETED'), color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' };
      default:
        return { label: t('candidateReports.assessmentSummary.status.UNKNOWN'), color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300' };
    }
  };

  const statusInfo = getStatusInfo(status);
  
  return (
    <Badge 
      variant="secondary" 
      className={cn(statusInfo.color, className)}
    >
      {statusInfo.label}
    </Badge>
  );
};

const ScoreDisplay = ({ score, percentage, t }: { score: string; percentage: number; t: (key: string) => string }) => {
  const getScoreColor = (percentage: number): string => {
    if (percentage >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (percentage >= 60) return 'text-blue-600 dark:text-blue-400';
    if (percentage >= 40) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getProgressColor = (percentage: number): string => {
    if (percentage >= 80) return 'bg-emerald-500';
    if (percentage >= 60) return 'bg-blue-500';
    if (percentage >= 40) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{t('candidateReports.assessmentSummary.overallScore')}</span>
        <span className={cn("text-2xl font-bold", getScoreColor(percentage))}>
          {score}
        </span>
      </div>
      <div className="space-y-1">
        <Progress 
          value={percentage} 
          className="h-2" 
          style={{ 
            '--progress-foreground': getProgressColor(percentage).replace('bg-', '') 
          } as React.CSSProperties}
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>0%</span>
          <span className={getScoreColor(percentage)}>{percentage.toFixed(2)}%</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
};

const formatDuration = (seconds: number, t: (key: string) => string): string => {
  if (seconds < 60) {
    return `${seconds} ${t('candidateReports.assessmentSummary.seconds')}`;
  }
  
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes < 60) {
    return remainingSeconds > 0 ? `${minutes}${t('candidateReports.assessmentSummary.minutes')} ${remainingSeconds}${t('candidateReports.assessmentSummary.seconds')}` : `${minutes}${t('candidateReports.assessmentSummary.minutes')}`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes > 0) {
    return remainingSeconds > 0 
      ? `${hours}${t('candidateReports.assessmentSummary.hours')} ${remainingMinutes}${t('candidateReports.assessmentSummary.minutes')} ${remainingSeconds}${t('candidateReports.assessmentSummary.seconds')}`
      : `${hours}${t('candidateReports.assessmentSummary.hours')} ${remainingMinutes}${t('candidateReports.assessmentSummary.minutes')}`;
  }
  
  return `${hours}${t('candidateReports.assessmentSummary.hours')}`;
};

const formatDateTime = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export function AssessmentSummary({ data, assessmentId, candidateId }: AssessmentSummaryProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const { t } = useTranslation();
  
  if (!data || !data.assessmentDetails) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">{t('candidateReports.assessmentSummary.noAssessmentData')}</p>
        </div>
      </div>
    );
  }

  // Handle the data structure based on your API response
  const assessmentDetails = data.assessmentDetails || {};
  const finalScore = data.finalScore || 0;
  const processedAt = data.processedAt || new Date().toISOString();
  const schemaVersion = data.schemaVersion || '1.0';

  // Extract assessment details with fallbacks
  const details = {
    email: assessmentDetails.email || '',
    score: assessmentDetails.percentage || '0', //this was 
    username: assessmentDetails.username || '',
    percentage: assessmentDetails.percentage || 0,
    time_taken: assessmentDetails.time_taken || 0,
    date_joined: assessmentDetails.date_joined || '',
    is_proctored: assessmentDetails.is_proctored || false,
    mobile_number: assessmentDetails.mobile_number || '',
    profile_image: assessmentDetails.profile_image || null,
    result_status: assessmentDetails.result_status || 0,
    warning_count: assessmentDetails.warning_count || 0,
    assessment_name: assessmentDetails.assessment_name || 'Assessment',
    total_questions: assessmentDetails.total_questions || 0,
    candidate_end_time: assessmentDetails.candidate_end_time || '',
    attempted_questions: assessmentDetails.attempted_questions || 0,
    candidate_start_time: assessmentDetails.candidate_start_time || '',
    not_attempted_questions: assessmentDetails.not_attempted_questions || 0
  };

  const handleDownloadReport = async () => {
    if (!assessmentId || !candidateId) {
      toast.error('Please Try Again Later, Missing Information');
      return;
    }

    setIsDownloading(true);
    try {
      const result = await getCandidateAssessmentResult(assessmentId, candidateId);
      
      if (result.success && result.data) {
        // Convert base64 back to blob
        const binaryString = atob(result.data.content);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: result.data.mimeType });
        
        // Handle IE/Edge legacy support
        const nav = (window.navigator as any) || {};
        if (nav && typeof nav.msSaveOrOpenBlob === "function") {
          nav.msSaveOrOpenBlob(blob, result.data.filename);
          toast.success('Assessment report downloaded successfully');
          return;
        }
        
        // Create download link and trigger download
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.data.filename;
        document.body.appendChild(a);
        a.click();
        
        // Cleanup after a short delay
        setTimeout(() => {
          try {
            window.URL.revokeObjectURL(url);
          } catch (e) {
            // ignore cleanup errors
          }
          if (a.parentNode) a.parentNode.removeChild(a);
        }, 1000);
        
        toast.success('Assessment report downloaded successfully');
      } else {
        throw new Error(result.error || 'Failed to get file data');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to download assessment report');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-blue-600" />
              {t('candidateReports.assessmentSummary.title')}
            </CardTitle>
            <Button 
              onClick={handleDownloadReport}
              disabled={isDownloading}
              size="sm"
              className="flex items-center gap-2"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('candidateReports.assessmentSummary.downloading')}
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  {t('candidateReports.assessmentSummary.downloadReport')}
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg">{details.assessment_name}</h3>
              <p className="text-sm text-muted-foreground">
                {t('candidateReports.assessmentSummary.candidate')}: {details.username} ({details.email})
              </p>
            </div>
            <StatusBadge status={details.result_status} t={t} />
          </div>
          
          <Separator />
          
          <ScoreDisplay 
            score={parseFloat(details.score).toFixed(2)} 
            percentage={details.percentage}
            t={t}
          />
        </CardContent>
      </Card>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t('candidateReports.assessmentSummary.attempted')}</p>
                <p className="text-xl font-bold">
                  {details.attempted_questions}/{details.total_questions}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t('candidateReports.assessmentSummary.timeTaken')}</p>
                <p className="text-xl font-bold">{formatDuration(details.time_taken, t)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t('candidateReports.assessmentSummary.attempted')}</p>
                <p className="text-xl font-bold">
                  {Math.round((details.attempted_questions / details.total_questions) * 100)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={cn(
                "p-2 rounded-lg",
                details.warning_count > 0 
                  ? "bg-red-100 dark:bg-red-900/30" 
                  : "bg-emerald-100 dark:bg-emerald-900/30"
              )}>
                {details.warning_count > 0 ? (
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                ) : (
                  <Award className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t('candidateReports.assessmentSummary.warnings')}</p>
                <p className="text-xl font-bold">{details.warning_count}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assessment Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {t('candidateReports.assessmentSummary.assessmentDetails')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Start Time</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDateTime(details.candidate_start_time)}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">End Time</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDateTime(details.candidate_end_time)}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Proctored Assessment</p>
                  <Badge variant={details.is_proctored ? "default" : "secondary"}>
                    {details.is_proctored ? "Yes" : "No"}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Final Score</p>
                  <p className="text-sm text-muted-foreground">{finalScore}/100</p>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div className="text-sm text-muted-foreground">
            <p>
              <span className="font-medium">Processed:</span> {formatDateTime(processedAt)}
            </p>
            <p>
              <span className="font-medium">Schema Version:</span> {schemaVersion}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Performance Analysis */}
      {details.not_attempted_questions > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              Areas for Improvement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm">
                {details.not_attempted_questions} question(s) were not attempted out of {details.total_questions} total questions.
              </p>
              <p className="text-sm text-muted-foreground">
                Consider reviewing time management strategies for future assessments.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}