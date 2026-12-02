'use client';

import { useState, useMemo } from 'react';
import { useTranslation } from '@/components/providers/i18n-provider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  Loader2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Star,
  MessageSquare,
  Activity
} from 'lucide-react';
import { useProcessingStatus } from '@/hooks/use-processing-status';
import type { Candidate } from '@/types/candidate';
import type { JSX } from 'react';
import { getProcessingStageInfo, asLevelProgressItems } from '@/lib/candidate-helper';
import { formatDatesInText } from '@/lib/format';

interface StepperDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateId: string;
  stage: string;
  candidate: Candidate;
}

export function StepperDialog({
  open,
  onOpenChange, // If this causes serialization issues, consider removing or refactoring how dialog open state is managed.
  candidateId,
  stage,
  candidate
}: StepperDialogProps) {
  const { t } = useTranslation();
  const [isLoading] = useState(false); // setIsLoading is unused, so remove it

  const stageData = useMemo(() => {
    return candidate.candidateProgress?.stageProgressItems?.find(
      (item) => item.stageType === stage
    );
  }, [candidate, stage]);
  const levelItems = asLevelProgressItems(stageData);

  const isInProgress = stageData?.status === 'IN_PROGRESS';

  // Get processing info for this specific stage
  const { processingStage, latestQueueId } = useMemo(() => {
    const info = getProcessingStageInfo(candidate);
    // Only return queue ID if this dialog is showing the processing stage
    if (info.processingStage?.stageType === stage) {
      return info;
    }
    return { processingStage: null, latestQueueId: null };
  }, [candidate, stage]);

  const shouldEnablePolling = useMemo(() => {
    const shouldEnable =
      open &&
      isInProgress &&
      !!latestQueueId &&
      stage === processingStage?.stageType;
    return shouldEnable;
  }, [open, isInProgress, latestQueueId, stage, processingStage, candidateId]);

  // Use the hook with just the queueId
  const { status: processingStatus } = useProcessingStatus(latestQueueId);

  const isCompleted = stageData?.status === 'COMPLETED';

  const getStatusVariant = (status: string) => {
    let variant: 'default' | 'secondary' | 'destructive' | 'outline';
    switch (status.toUpperCase()) {
      case 'COMPLETED':
        variant = 'default';
        break;
      case 'PROCESSING':
        variant = 'secondary';
        break;
      case 'FAILED':
        variant = 'destructive';
        break;
      default:
        variant = 'outline';
    }

    return variant;
  };

  const formatDate = (dateString: string) => {
    const formatted = new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    return formatted;
  };

  const getStageTitle = () => {
    const stageKey = `candidateReports.stageTypes.${stage}` as const;
    const title = t(stageKey);
    
    // If translation not found, fallback to a default pattern
    if (title === stageKey) {
      return `${stage} ${t('candidateReports.stageDetails.title')}`;
    }
    
    return title;
  };

  const getStageIcon = () => {
    let icon: JSX.Element;
    if (isCompleted) {
      icon = <CheckCircle2 className='h-5 w-5 text-emerald-600' />;
    } else if (isInProgress) {
      icon = <Clock className='h-5 w-5 animate-pulse text-amber-600' />;
    } else {
      icon = <AlertCircle className='text-muted-foreground h-5 w-5' />;
    }

    return icon;
  };

  const fullName =
    candidate.name ||
    (candidate.firstName && candidate.lastName
      ? `${candidate.firstName} ${candidate.lastName}`
      : candidate.firstName || candidate.lastName || t('candidateReports.candidate.unknownCandidate'));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[80vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader className='space-y-3'>
          <DialogTitle className='flex items-center gap-2 text-xl'>
            {getStageIcon()}
            {getStageTitle()}
          </DialogTitle>
          <DialogDescription className='text-base'>
            {t('candidateReports.stageDetails.description').replace('{{candidateName}}', fullName)}
          </DialogDescription>
        </DialogHeader>

        <div className='mt-6 space-y-6'>
          {isLoading ? (
            <div className='flex items-center justify-center py-8'>
              <div className='flex items-center gap-2'>
                <Loader2 className='h-4 w-4 animate-spin' />
                <span className='text-sm'>{t('candidateReports.stageDetails.loadingStageData')}</span>
              </div>
            </div>
          ) : (
            <>
              {/* Status Section */}
              <div className='space-y-4'>
                <div className='flex items-center justify-between'>
                  <span className='text-sm font-medium'>{t('candidateReports.stageDetails.stageStatus')}</span>
                  <Badge
                    variant={getStatusVariant(stageData?.status || 'PENDING')}
                  >
                    {t(`candidateReports.stageStatus.${stageData?.status || 'PENDING'}`)}
                  </Badge>
                </div>

                {stageData?.startedAt && (
                  <div className='flex items-center justify-between'>
                    <span className='text-sm font-medium'>{t('candidateReports.stageDetails.startedDate')}</span>
                    <span className='text-muted-foreground text-sm'>
                      {formatDate(stageData.startedAt)}
                    </span>
                  </div>
                )}

                {stageData?.completedAt && (
                  <div className='flex items-center justify-between'>
                    <span className='text-sm font-medium'>{t('candidateReports.stageDetails.completedDate')}</span>
                    <span className='text-muted-foreground text-sm'>
                      {formatDate(stageData.completedAt)}
                    </span>
                  </div>
                )}

                {stageData?.stageScore && (
                  <div className='flex items-center justify-between'>
                    <span className='text-sm font-medium'>{t('candidateReports.stageDetails.stageScore')}</span>
                    <Badge
                      variant={
                        Number.parseInt(stageData.stageScore) >= 80
                          ? 'default'
                          : Number.parseInt(stageData.stageScore) >= 60
                            ? 'secondary'
                            : 'destructive'
                      }
                    >
                      {stageData.stageScore}
                    </Badge>
                  </div>
                )}
              </div>

              <Separator />

              {/* Processing Status - only show for in-progress stages with live data */}
              {shouldEnablePolling && processingStatus && (
                <>
                  <div className='space-y-4'>
                    <h4 className='flex items-center gap-2 text-sm font-medium'>
                      <Activity className='h-4 w-4' />
                      {t('candidateReports.processingStatus.title')} ({t('candidateReports.processingStatus.queueLabel')} {latestQueueId})
                    </h4>
                    <div className='space-y-3'>
                      <div className='flex items-center justify-between'>
                        <span className='text-sm'>{t('candidateReports.processingStatus.progress')}</span>
                        <span className='text-sm font-semibold'>
                          {processingStatus.progress}%
                        </span>
                      </div>
                      <Progress
                        value={processingStatus.progress}
                        className='h-2'
                      />

                      <div className='flex items-center justify-between'>
                        <span className='text-sm font-medium'>{t('candidateReports.processingStatus.queueId')}</span>
                        <code className='bg-muted rounded px-2 py-1 font-mono text-xs'>
                          {processingStatus.queueId}
                        </code>
                      </div>

                      <div className='flex items-center justify-between'>
                        <span className='text-sm font-medium'>{t('candidateReports.processingStatus.status')}</span>
                        <Badge
                          variant={getStatusVariant(processingStatus.status)}
                        >
                          {processingStatus.status}
                        </Badge>
                      </div>

                      {processingStatus.attachment && (
                        <div className='flex items-center justify-between'>
                          <span className='text-sm font-medium'>
                            {t('candidateReports.processingStatus.processingFile')}
                          </span>
                          <span className='text-muted-foreground text-sm'>
                            {processingStatus.attachment.name}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {/* Level Progress Items */}
              {levelItems.length > 0 && (
                  <>
                    <div className='space-y-4'>
                      <h4 className='flex items-center gap-2 text-sm font-medium'>
                        <Star className='h-4 w-4' />
                        {t('candidateReports.levelProgress.title')} ({t('candidateReports.levelProgress.levelsCount').replace('{{count}}', levelItems.length.toString())})
                      </h4>
                      <div className='space-y-4'>
                        {levelItems.map((level) => (
                          <div
                            key={level.id}
                            className='space-y-3 rounded-lg border p-4'
                          >
                            <div className='flex items-center justify-between'>
                              <h5 className='font-medium'>{level.name}</h5>
                              <Badge variant={getStatusVariant(level.status)}>
                                {level.status}
                              </Badge>
                            </div>

                            {level.description && (
                              <p className='text-muted-foreground text-sm'>
                                {level.description}
                              </p>
                            )}

                            {level.levelScore && (
                              <div className='flex items-center justify-between'>
                                <span className='text-sm font-medium'>
                                  {t('candidateReports.levelProgress.levelScore')}
                                </span>
                                <Badge variant='secondary'>
                                  {level.levelScore}
                                </Badge>
                              </div>
                            )}

                            {level.startedAt && (
                              <div className='flex items-center justify-between text-xs'>
                                <span className='text-muted-foreground'>
                                  {t('candidateReports.levelProgress.startedAt')}
                                </span>
                                <span>{formatDate(level.startedAt)}</span>
                              </div>
                            )}

                            {level.completedAt && (
                              <div className='flex items-center justify-between text-xs'>
                                <span className='text-muted-foreground'>
                                  {t('candidateReports.levelProgress.completedAt')}
                                </span>
                                <span>{formatDate(level.completedAt)}</span>
                              </div>
                            )}

                            {/* Attempts */}
                            {level.attempts && level.attempts.length > 0 && (
                              <div className='space-y-2'>
                                <h6 className='text-sm font-medium'>
                                  {t('candidateReports.levelProgress.attempts')} ({level.attempts.length})
                                </h6>
                                <div className='space-y-2'>
                                  {level.attempts.map(
                                    (attempt, attemptIndex) => (
                                      <div
                                        key={attempt.id}
                                        className='bg-muted/50 space-y-2 rounded p-3'
                                      >
                                        <div className='flex items-center justify-between'>
                                          <span className='text-xs font-medium'>
                                            Attempt #{attemptIndex + 1}
                                          </span>
                                          <Badge
                                            variant={getStatusVariant(
                                              attempt.status
                                            )}
                                            className='text-xs'
                                          >
                                            {attempt.status}
                                          </Badge>
                                        </div>

                                        {attempt.attemptScore && (
                                          <div className='flex items-center justify-between'>
                                            <span className='text-xs'>
                                              Score
                                            </span>
                                            <span className='text-xs font-medium'>
                                              {attempt.attemptScore}
                                            </span>
                                          </div>
                                        )}

                                        {attempt.summaryFeedback && (
                                          <div className='space-y-1'>
                                            <span className='text-xs font-medium'>
                                              Feedback
                                            </span>
                                            <p className='text-muted-foreground text-xs leading-relaxed'>
                                              {formatDatesInText(attempt.summaryFeedback)}
                                            </p>
                                          </div>
                                        )}

                                        <div className='text-muted-foreground flex items-center justify-between text-xs'>
                                          <span>
                                            Queue ID: {attempt.queueId}
                                          </span>
                                          {attempt.completedAt && (
                                            <span>
                                              {formatDate(attempt.completedAt)}
                                            </span>
                                          )}
                                        </div>

                                        {attempt.timeSpentSeconds && (
                                          <div className='text-muted-foreground flex items-center justify-between text-xs'>
                                            <span>Duration</span>
                                            <span>
                                              {Math.round(
                                                attempt.timeSpentSeconds / 60
                                              )}{' '}
                                              minutes
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    )
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    <Separator />
                  </>
                )}

              {/* Stage Description */}
              {stageData?.description && (
                <>
                  <div className='space-y-4'>
                    <h4 className='flex items-center gap-2 text-sm font-medium'>
                      <MessageSquare className='h-4 w-4' />
                      {t('candidateReports.stageDescription.title')}
                    </h4>
                    <p className='text-muted-foreground text-sm leading-relaxed'>
                      {stageData.description}
                    </p>
                  </div>
                  <Separator />
                </>
              )}

              {/* Risk Assessment */}
              {candidate.riskStatus && (
                <div className='space-y-4'>
                  <div className='flex items-center justify-between'>
                    <span className='text-sm font-medium'>{t('candidateReports.riskAssessment.title')}</span>
                    <Badge
                      variant={
                        candidate.riskStatus === 'LOW'
                          ? 'default'
                          : candidate.riskStatus === 'MEDIUM'
                            ? 'secondary'
                            : 'destructive'
                      }
                    >
                      {t(`candidateReports.riskAssessment.${candidate.riskStatus.toLowerCase()}Risk`)}
                    </Badge>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
