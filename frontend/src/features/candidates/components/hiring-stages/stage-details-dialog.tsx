'use client';

import { useState, useEffect, useCallback } from 'react';
import { stageStatusLabel } from '@/lib/stage-status';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  History
} from 'lucide-react';
import type { Candidate } from '@/types/candidate';

import { SourcingSummary } from './components/sourcing-summary';
import { LoadingState } from './components/loading-state';
import type { ProcessingProgress } from './types';
import type { StageStatus } from '@/types/candidate';
import { ScreeningSummary } from './components/screening-summary';
import { useTranslation } from '@/components/providers/i18n-provider';
import { AssessmentSummary } from './components/assessment-summary';
import { InterviewReport } from './components/interview-report';
import { ScreeningTranscript } from './components/screening-transcript';
import { InterviewTranscript } from './components/interview-transcript';
import { OfferSummary } from './components/offer-summary';
import { getCandidateStageAttempts } from '@/lib/actions/candidate';
import { asLevelProgressItems } from '@/lib/candidate-helper';
import { StageTimeline } from './components/stage-timeline';
import { ResumeViewer } from './components/resume-viewer';
import { PreScreening } from './components/pre-screening';

// API Data Types - Updated to match new API structure
interface StageAttemptNew {
  id: number;
  levelProgressId: number;
  status: string;
  startedAt?: string;
  completedAt?: string;
  scheduledAt?: string | null;
  attemptScore?: string;
  queueId?: number;
  summaryFeedback?: string;
  feedbackVisibility?: string;
  timeSpentSeconds?: number | null;
  rawData?: any;
  processedData?: any;
  createdAt: string;
  feedbackNotes?: string | null;
  updatedAt: string;
  metaData?: any;
}

interface LevelProgressNew {
  id: number;
  name: string;
  description: string;
  stageType: string;
  stageProgressId: number;
  levelId: number;
  status: string;
  startedAt?: string;
  completedAt?: string;
  levelScore?: string | null;
  createdAt: string;
  updatedAt: string;
  feedbackNotes?: string;
  attempts: StageAttemptNew[];
}

interface StageProgressNew {
  id: number;
  name: string;
  description: string;
  stageType: string;
  candidateProgressId: number;
  stageId: number;
  status: string;
  startedAt: string;
  completedAt?: string;
  stageScore?: string;
  feedbackNotes?: string;
  createdAt: string;
  updatedAt: string;
  levelProgressItems: LevelProgressNew[];
}



// To address the serialization error for function props,
// we use the "use client" directive at the top of the file
interface StageDetailsDialogProps
  extends Omit<React.ComponentProps<typeof Dialog>, 'onOpenChange'> {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  candidate: Candidate;
  stageType?: string;
  stageProgressId?: number | null;
  candidateProgress?: ProcessingProgress | null;
}

export function StageDetailsDialog({
  open,
  onOpenChange,
  candidate,
  stageType: stageTypeProp,
  stageProgressId,
  candidateProgress
}: StageDetailsDialogProps) {
  const { t } = useTranslation();
  const [isLoading] = useState(false);
  const [stageLevelsData, setStageLevelsData] = useState<StageProgressNew | null>(null);
  const [isLoadingLevels, setIsLoadingLevels] = useState(false);
  const [activeTab, setActiveTab] = useState<string | null>(null);

  const stageData = candidate.candidateProgress?.stageProgressItems?.find((item) =>
    stageProgressId != null ? item.id === stageProgressId : item.stageType === stageTypeProp
  );
  const stageType = stageData?.stageType || stageTypeProp || '';

  // Fetch stage levels data from API
  const fetchStageLevelsData = useCallback(async () => {
    if (!stageData?.id) return;

    setIsLoadingLevels(true);
    try {
      const response = await getCandidateStageAttempts(stageData.id);
      if (response.error) {
        throw new Error("Failed to fetch stage levels data");
      }

      // Handle the new API response structure
      if (response.data && response.data.success && response.data.stage) {
        const stage = response.data.stage;
        setStageLevelsData({
          ...stage,
          levelProgressItems: asLevelProgressItems(stage)
        });
      }
    } catch (error) {
      // Error is already handled by showErrorToast: true
    } finally {
      setIsLoadingLevels(false);
    }
  }, [stageData?.id]);

  // Fetch data when dialog opens
  useEffect(() => {
    if (open && stageData?.id) {
      fetchStageLevelsData();
    }
  }, [open, stageData?.id, fetchStageLevelsData]);

  // Refetch data when real-time processing completes
  useEffect(() => {
    if (candidateProgress?.eventType === 'job-progress' &&
      candidateProgress.status === 'completed' &&
      stageData?.id) {
      // Add a small delay to ensure backend has updated the data
      const timeout = setTimeout(() => {
        fetchStageLevelsData();
      }, 1000);

      return () => clearTimeout(timeout);
    }
  }, [candidateProgress, stageData?.id, fetchStageLevelsData]);

  const fullName =
    candidate.name ||
    (candidate.firstName && candidate.lastName
      ? `${candidate.firstName} ${candidate.lastName}`
      : candidate.firstName || candidate.lastName || t('candidateReports.candidate.unknownCandidate'));

  const getStageTitle = () => {
    return t(`candidateReports.stageTypes.${stageType}`) || `${stageType} Stage`;
  };

  const isStageCompleted = (status?: StageStatus): boolean => {
    return status === ('COMPLETED' as StageStatus);
  };

  const getStageIcon = () => {
    if (isStageCompleted(stageData?.status)) {
      return <CheckCircle2 className='h-5 w-5 text-emerald-600' />;
    } else if (stageData?.status === 'IN_PROGRESS') {
      return <Clock className='h-5 w-5 animate-pulse text-amber-600' />;
    }
    return <AlertCircle className='text-muted-foreground h-5 w-5' />;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getSourcingData = () => {
    if (stageType !== 'SOURCING') return null;

    // Check old data structure first
    const latestLevel = asLevelProgressItems(stageData)[0];
    const latestAttempt = latestLevel?.attempts?.[0];
    let processedData = latestAttempt?.processedData;

    // If no processedData in old structure, check new API data
    if (!processedData && stageLevelsData?.levelProgressItems && stageLevelsData.levelProgressItems.length > 0) {
      const newLatestLevel = stageLevelsData.levelProgressItems[0];
      const newLatestAttempt = newLatestLevel?.attempts?.[0];
      processedData = newLatestAttempt?.processedData;
    }

    return { latestLevel, latestAttempt, processedData };
  };

  const getScreeningData = () => {
    if (stageType !== 'SCREENING') return null;

    // Check old data structure first
    const latestLevel = asLevelProgressItems(stageData)[0];
    const latestAttempt = latestLevel?.attempts?.[0];
    let processedData = latestAttempt?.processedData;

    // If no processedData in old structure, check new API data
    if (!processedData && stageLevelsData?.levelProgressItems && stageLevelsData.levelProgressItems.length > 0) {
      const newLatestLevel = stageLevelsData.levelProgressItems[0];
      const newLatestAttempt = newLatestLevel?.attempts?.[0];
      processedData = newLatestAttempt?.processedData;
    }

    return { latestLevel, latestAttempt, processedData };
  };

  const getAssessmentData = () => {
    if (stageType !== 'ASSESSMENT') return null;

    // Check old data structure first
    const latestLevel = asLevelProgressItems(stageData)[0];
    const latestAttempt = latestLevel?.attempts?.[0];
    let processedData = latestAttempt?.processedData;

    // If no processedData in old structure, check new API data
    if (!processedData && stageLevelsData?.levelProgressItems && stageLevelsData.levelProgressItems.length > 0) {
      const newLatestLevel = stageLevelsData.levelProgressItems[0];
      const newLatestAttempt = newLatestLevel?.attempts?.[0];
      processedData = newLatestAttempt?.processedData;
    }

    return { latestLevel, latestAttempt, processedData };
  };

  const getInterviewData = () => {
    if (stageType !== 'INTERVIEW') return null;

    // Check old data structure first
    const latestLevel = asLevelProgressItems(stageData)[0];
    const latestAttempt = latestLevel?.attempts?.[0];
    let processedData = latestAttempt?.processedData;

    // If no processedData in old structure, check new API data
    if (!processedData && stageLevelsData?.levelProgressItems && stageLevelsData.levelProgressItems.length > 0) {
      const newLatestLevel = stageLevelsData.levelProgressItems[0];
      const newLatestAttempt = newLatestLevel?.attempts?.[0];
      processedData = newLatestAttempt?.processedData;
    }

    return { latestLevel, latestAttempt, processedData };
  };

  const handleOpenChange = (open: boolean) => {
    if (typeof onOpenChange === 'function') {
      onOpenChange(open);
    }
  };

  if (!stageData) {
    return null;
  }

  const isCompleted = stageData.status === ('COMPLETED' as StageStatus);

  // Get data (these functions now check both old and new API data)
  const sourcingData = getSourcingData();
  const screeningData = getScreeningData();
  const assessmentData = getAssessmentData();
  const interviewData = getInterviewData();

  // Check if a report is actually generated (has processed data)
  // This will now reflect data from both old structure and new API
  const hasReportData = isCompleted && (
    (stageType === 'SOURCING' && sourcingData?.processedData) ||
    (stageType === 'SCREENING' && screeningData?.processedData) ||
    (stageType === 'ASSESSMENT' && assessmentData?.processedData) ||
    (stageType === 'INTERVIEW' && interviewData?.processedData) ||
    (stageType === 'OFFER')
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='h-[95vh] max-h-[95vh] w-[98vw] flex flex-col overflow-y-auto p-0 sm:max-w-6xl'>
        <DialogHeader className='border-border bg-muted/30 space-y-2 border-b px-6 py-3 max-h-fit'>
          <DialogTitle className='text-foreground flex items-center gap-2 text-xl'>
            {getStageIcon()}
            {getStageTitle()}
          </DialogTitle>

          {/* Using div instead of DialogDescription to avoid p > div nesting */}
          <div className='text-muted-foreground text-sm'>
            <div className='flex items-center justify-between'>
              <span>
                {t('candidateReports.stageDetailsDialog.professionalAnalysisReport').replace('{{candidateName}}', fullName)}
              </span>
              <div className='flex items-center gap-1.5'>
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full ${isCompleted
                    ? 'bg-emerald-500'
                    : stageData.status === ('IN_PROGRESS' as StageStatus)
                      ? 'animate-pulse bg-amber-500'
                      : 'bg-red-500'
                    }`}
                />
                <span className='text-foreground text-sm font-medium'>
                  {stageStatusLabel(stageData.status)}
                </span>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className='mt-2 space-y-6 px-6 pb-20'>
          {isLoading ? (
            <LoadingState />
          ) : (
            <>
              {/* Smart default tabs - users can always switch manually */}
              <Tabs
                value={activeTab || (hasReportData ? 'report' : (isLoadingLevels ? 'report' : 'timeline'))}
                onValueChange={(value) => {
                  setActiveTab(value);
                }}
                className='w-full'
              >
                <TabsList
                  className={`mb-4 grid ${stageType === 'SCREENING' || stageType === 'INTERVIEW'
                      ? 'grid-cols-5'
                      : 'grid-cols-4'
                    }`}
                >
                  <TabsTrigger value='report'>{t('candidateReports.stageDetailsDialog.tabs.report')}</TabsTrigger>
                  <TabsTrigger value='timeline'>{t('candidateReports.stageDetailsDialog.tabs.timeline')}</TabsTrigger>
                  {(stageType === 'SCREENING' || stageType === 'INTERVIEW') && (
                    <TabsTrigger value='transcript'>{t('candidateReports.stageDetailsDialog.tabs.transcript')}</TabsTrigger>
                  )}
                  <TabsTrigger value='prescreening'>{t('candidateReports.stageDetailsDialog.tabs.prescreening')}</TabsTrigger>
                  <TabsTrigger value='resume'>{t('candidateReports.stageDetailsDialog.tabs.resume')}</TabsTrigger>
                </TabsList>

                {/* Report tab - always shown */}
                <TabsContent value='report' className='space-y-6'>
                  {isLoadingLevels ? (
                    <div className='space-y-6'>
                      <div className='flex flex-col items-center justify-center py-16 text-center'>
                        {/* Enhanced loading animation */}
                        <div className='relative mb-6'>
                          <div className='animate-spin rounded-full h-12 w-12 border-4 border-gray-200'></div>
                          <div className='animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent absolute top-0 left-0'></div>
                        </div>

                        {/* Loading text with better styling */}
                        <div className='space-y-3'>
                          <p className='text-foreground text-xl font-semibold'>
                            {t('candidateReports.stageDetailsDialog.loading.title')}
                          </p>
                          <p className='text-muted-foreground text-base max-w-md'>
                            {t('candidateReports.stageDetailsDialog.loading.description')}
                          </p>
                        </div>

                        {/* Loading indicator dots */}
                        <div className='flex space-x-1 mt-6'>
                          <div className='animate-pulse h-2 w-2 bg-blue-500 rounded-full'></div>
                          <div className='animate-pulse h-2 w-2 bg-blue-500 rounded-full animation-delay-200'></div>
                          <div className='animate-pulse h-2 w-2 bg-blue-500 rounded-full animation-delay-400'></div>
                        </div>
                      </div>
                    </div>
                  ) : hasReportData ? (
                    <>
                      {stageType === 'SOURCING' &&
                        sourcingData?.processedData && (
                          <SourcingSummary
                            processedData={sourcingData.processedData}
                          />
                        )}
                      {stageType === 'SCREENING' &&
                        screeningData?.processedData && (
                          <ScreeningSummary data={screeningData.processedData} />
                        )}
                      {stageType === 'ASSESSMENT' &&
                        assessmentData?.processedData && (
                          <AssessmentSummary
                            data={assessmentData.processedData}
                            assessmentId={assessmentData.processedData?.codexAssessmentId}
                            candidateId={assessmentData.processedData?.codexCandidateId}
                          />
                        )}
                      {stageType === 'INTERVIEW' &&
                        interviewData?.processedData && (
                          <InterviewReport
                            data={interviewData.processedData}
                            candidateName={fullName}
                            position={candidate.currentPosition || undefined}
                            interviewDate={stageData?.completedAt ? formatDate(stageData.completedAt) : undefined}
                          />
                        )}
                      {stageType === 'OFFER' && (
                        <OfferSummary />
                      )}
                    </>
                  ) : (
                    <div className='flex flex-col items-center justify-center py-12 text-center'>
                      <div className='w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4'>
                        <History className='h-8 w-8 text-gray-400' />
                      </div>
                      <p className='text-foreground text-lg font-medium mb-2'>
                        {t('candidateReports.stageDetailsDialog.noReport.title')}
                      </p>
                      <p className='text-muted-foreground text-sm max-w-md'>
                        {t('candidateReports.stageDetailsDialog.noReport.description')}
                      </p>
                    </div>
                  )}
                </TabsContent>

                {/* Timeline tab - always shown */}
                <TabsContent value='timeline' className='space-y-6'>
                  {isLoadingLevels ? (
                    <LoadingState />
                  ) : stageLevelsData ? (
                    <div className="space-y-6">
                      {/* Stage Overview */}
                      <Card className='border-slate-200 dark:border-slate-700'>
                        <CardHeader className='pb-2'>
                          <CardTitle className='flex items-center gap-2 text-lg'>
                            <History className='h-5 w-5 text-slate-600 dark:text-slate-400' />
                            {t('candidateReports.stageDetailsDialog.timeline.overview').replace('{{stageName}}', stageLevelsData.name)}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-emerald-600">
                                {stageLevelsData.levelProgressItems.filter(item => item.status === 'COMPLETED').length}
                              </div>
                              <div className="text-xs text-gray-600">{t('candidateReports.stageDetailsDialog.timeline.completedLevels')}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-amber-600">
                                {stageLevelsData.levelProgressItems.filter(item => item.status === 'IN_PROGRESS').length}
                              </div>
                              <div className="text-xs text-gray-600">{t('candidateReports.stageDetailsDialog.timeline.inProgress')}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-600">
                                {stageLevelsData.levelProgressItems.reduce((total, item) => total + item.attempts.length, 0)}
                              </div>
                              <div className="text-xs text-gray-600">{t('candidateReports.stageDetailsDialog.timeline.totalAttempts')}</div>
                            </div>
                          </div>

                          {/* Stage Details */}
                          <div className="border-t pt-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="font-medium">{t('candidateReports.stageDetailsDialog.timeline.stageStatus')}:</span>
                                <span className={`ml-2 px-2 py-1 rounded text-xs ${stageLevelsData.status === 'COMPLETED'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                  : stageLevelsData.status === 'IN_PROGRESS'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                    : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
                                  }`}>
                                  {stageStatusLabel(stageLevelsData.status)}
                                </span>
                              </div>
                              <div>
                                <span className="font-medium">{t('candidateReports.stageDetailsDialog.timeline.stageScore')}:</span>
                                <span className="ml-2">{stageLevelsData.stageScore || t('common.notAvailable')}</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Stage Timeline Component with Action Buttons */}
                      <StageTimeline
                        stageData={stageLevelsData as any}
                        candidateId={candidate.id.toString()}
                        assessmentCandidateId={candidate.assessmentCandidateId?.toString() || null}
                        jobId={candidate.jobId}
                        stageType={stageType}
                        onRefresh={fetchStageLevelsData}
                      />
                    </div>
                  ) : (
                    <div className='flex flex-col items-center justify-center py-12 text-center'>
                      <History className='h-12 w-12 text-muted-foreground/50 mb-4' />
                      <p className='text-muted-foreground text-lg mb-2'>
                        {t('candidateReports.stageDetailsDialog.timeline.noData.title')}
                      </p>
                      <p className='text-muted-foreground text-sm'>
                        {t('candidateReports.stageDetailsDialog.timeline.noData.description')}
                      </p>
                    </div>
                  )}
                </TabsContent>

                {/* Transcript Tab */}
                {(stageType === 'SCREENING' || stageType === 'INTERVIEW') && (
                  <TabsContent value='transcript' className='min-h-[500px] space-y-6'>
                    {(() => {
                      // Prefer stageLevelsData (fresh API fetch), fall back to stageData
                      const attemptId =
                        stageLevelsData?.levelProgressItems?.[0]?.attempts?.[0]?.id ??
                        asLevelProgressItems(stageData)[0]?.attempts?.[0]?.id;
                      if (!attemptId) {
                        return (
                          <div className='text-muted-foreground flex flex-col items-center justify-center py-12 text-center'>
                            {t('candidateReports.stageDetailsDialog.transcriptNotAvailable')}
                          </div>
                        );
                      }
                      return stageType === 'SCREENING'
                        ? <ScreeningTranscript attemptId={attemptId} />
                        : <InterviewTranscript attemptId={attemptId} />;
                    })()}
                  </TabsContent>
                )}

                {/* Pre-Screening tab */}
                <TabsContent value='prescreening' className='space-y-6'>
                  <PreScreening
                    jobId={candidate.jobId.toString()}
                    candidateId={candidate.id.toString()}
                  />
                </TabsContent>

                {/* Resume tab */}
                <TabsContent value='resume' className='space-y-6'>
                  <ResumeViewer
                    candidateId={candidate.id.toString()}
                    candidateName={fullName}
                  />
                </TabsContent>

              </Tabs>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
