'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronDown,
  Calendar,
  History,
  Plus,
  Loader2,
  X
} from 'lucide-react';
import type { StageProgressItem } from '@/types/candidate';
import { asLevelProgressItems } from '@/lib/candidate-helper';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  startAssessment,
  startScreening,
  markOfferComplete
} from '@/lib/actions/candidate';
import { formatDatesInText } from '@/lib/format';
import { cancelScheduledCall } from '@/lib/actions/screening';
import { useTranslation } from '@/components/providers/i18n-provider';
import { CancelReasonPopover } from '@/components/cancel-reason-popover';
import {
  ScheduleInterviewDialog,
  CancelInterviewAttemptPopover,
  RescheduleInterviewAttemptDialog
} from '@/features/interview/components';

interface StageTimelineProps {
  stageData: StageProgressItem;
  candidateId: string;
  assessmentCandidateId?: string | null;
  jobId: number;
  stageType: string;
  onRefresh?: () => void;
}

export function StageTimeline({
  stageData,
  candidateId,
  assessmentCandidateId,
  jobId,
  stageType,
  onRefresh
}: StageTimelineProps) {
  const { t } = useTranslation();
  const [expandedLevels, setExpandedLevels] = useState<Set<number>>(
    new Set([0])
  );
  const [expandedAttempts, setExpandedAttempts] = useState<Set<number>>(
    new Set()
  );
  const [loadingScreening, setLoadingScreening] = useState<number | null>(null);
  const [loadingAssessment, setLoadingAssessment] = useState(false);
  const [assessmentError, setAssessmentError] = useState<string | null>(null);
  const [assessmentStarted, setAssessmentStarted] = useState(false);
  const [loadingOffer, setLoadingOffer] = useState(false);
  const [loadingCancel, setLoadingCancel] = useState<number | null>(null);
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false);
  const [selectedAttemptId, setSelectedAttemptId] = useState<number | null>(
    null
  );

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

  const toggleLevel = (index: number) => {
    setExpandedLevels((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const toggleAttempt = (attemptId: number) => {
    setExpandedAttempts((prev) => {
      const next = new Set(prev);
      if (next.has(attemptId)) {
        next.delete(attemptId);
      } else {
        next.add(attemptId);
      }
      return next;
    });
  };

  const getStatusIcon = (status: string, size: 'sm' | 'md' | 'lg' = 'md') => {
    const sizeClass =
      size === 'lg' ? 'h-6 w-6' : size === 'md' ? 'h-5 w-5' : 'h-4 w-4';

    switch (status) {
      case 'COMPLETED':
        return <CheckCircle2 className={cn(sizeClass, 'text-emerald-600')} />;
      case 'IN_PROGRESS':
        return (
          <Clock className={cn(sizeClass, 'animate-pulse text-amber-600')} />
        );
      case 'SCHEDULED':
        return <Calendar className={cn(sizeClass, 'text-yellow-600')} />;
      case 'FAILED':
        return <AlertCircle className={cn(sizeClass, 'text-red-600')} />;
      default:
        return <AlertCircle className={cn(sizeClass, 'text-slate-400')} />;
    }
  };

  // Helper function to get the most recent attempt based on startedAt date
  const getMostRecentAttempt = (attempts: any[]) => {
    if (!attempts || attempts.length === 0) return null;

    return attempts.reduce((mostRecent, current) => {
      const mostRecentDate = new Date(
        mostRecent.startedAt || mostRecent.createdAt || 0
      );
      const currentDate = new Date(current.startedAt || current.createdAt || 0);
      return currentDate > mostRecentDate ? current : mostRecent;
    });
  };

  // Handle Attempt Screening button click
  const handleAttemptScreening = async (levelId: number) => {
    setLoadingScreening(levelId);
    try {
      const res = await startScreening(candidateId);
      if (!res.success) {
        toast.error(typeof res.error === 'string' ? res.error : 'Failed to start screening');
        return;
      }
      // Refresh stage attempt data after successful screening start
      onRefresh?.();
    } finally {
      setLoadingScreening(null);
    }
  };

  // Handle Attempt Assessment button click
  const handleAddCandidate = async (candidateId: string) => {
    setAssessmentError(null);
    setLoadingAssessment(true);
    try {
      const res = await startAssessment({ candidateId });
      if (!res.success) {
        setAssessmentError(
          typeof res.error === 'string'
            ? res.error
            : 'Failed to start assessment'
        );
        return;
      }
      setAssessmentStarted(true);
    } catch (error) {
      setAssessmentError('An error occurred while starting the assessment');
    } finally {
      setLoadingAssessment(false);
    }
  };

  // Handle Send Offer button click
  const handleSendOffer = async () => {
    setLoadingOffer(true);
    try {
      const res = await markOfferComplete(candidateId, { OfferSent: true });
      if (!res.success) {
        toast.error(typeof res.error === 'string' ? res.error : 'Failed to send offer');
        return;
      }
      // Refresh stage attempt data after successful offer send
      onRefresh?.();
    } finally {
      setLoadingOffer(false);
    }
  };

  // Handle Cancel Scheduled Call button click
  const handleCancelScheduledCall = async (
    attemptId: number,
    reason: string
  ) => {
    setLoadingCancel(attemptId);
    try {
      const res = await cancelScheduledCall(attemptId, { reason });
      if (!res.success) {
        toast.error(typeof res.error === 'string' ? res.error : 'Failed to cancel scheduled call');
        return;
      }
      // Refresh stage attempt data after successful cancellation
      onRefresh?.();
    } finally {
      setLoadingCancel(null);
    }
  };

  const levelItems = asLevelProgressItems(stageData);

  return (
    <div className='relative space-y-6'>
      {/* Activity Feed Style Timeline */}
      {levelItems.length > 0 && (
          <div className='space-y-4'>
            <h4 className='text-muted-foreground mb-3 text-sm font-medium'>
              Activity
            </h4>
            <div className='relative space-y-3'>
              {/* Simple Vertical Line */}
              <div className='bg-border absolute top-2 bottom-2 left-4 w-px' />

              {levelItems.map((level, levelIndex) => (
                <div key={level.id} className='relative'>
                  {/* Level Entry */}
                  <div className='flex gap-3'>
                    {/* Simple Status Dot */}
                    <div
                      className={cn(
                        'bg-background relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2',
                        level.status === 'COMPLETED'
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30'
                          : level.status === 'IN_PROGRESS'
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/30'
                            : 'border-slate-300 bg-slate-50 dark:bg-slate-800'
                      )}
                    >
                      {getStatusIcon(level.status, 'sm')}
                    </div>

                    {/* Level Content */}
                    <div className='min-w-0 flex-1 pb-3'>
                      <div
                        className='cursor-pointer'
                        onClick={() => toggleLevel(levelIndex)}
                      >
                        <div className='mb-1 flex items-center justify-between'>
                          <div className='flex items-center gap-2'>
                            <h5 className='text-foreground text-sm font-medium'>
                              {level.name}
                            </h5>
                            <span className='text-muted-foreground text-xs'>
                              Level {levelIndex + 1}
                            </span>
                          </div>
                          <Button
                            variant='ghost'
                            size='sm'
                            className='h-6 w-6 p-0'
                          >
                            <ChevronDown
                              className={cn(
                                'h-3 w-3 transition-transform',
                                !expandedLevels.has(levelIndex) && '-rotate-90'
                              )}
                            />
                          </Button>
                        </div>

                        {level.description && (
                          <p className='text-muted-foreground mb-2 text-xs'>
                            {level.description}
                          </p>
                        )}

                        <div className='text-muted-foreground flex gap-3 text-xs'>
                          {level.startedAt && (
                            <span>{formatDate(level.startedAt)}</span>
                          )}
                          {level.levelScore && (
                            <span className='font-medium text-emerald-600'>
                              Score: {level.levelScore}
                            </span>
                          )}
                          {level.attempts && level.attempts.length > 0 && (
                            <span>
                              {level.attempts.length} attempt
                              {level.attempts.length > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Attempts - Nested under levels */}
                      {expandedLevels.has(levelIndex) &&
                        level.attempts &&
                        level.attempts.length > 0 && (
                          <div className='border-border/50 mt-3 space-y-2 border-l pl-4'>
                            {level.attempts.map((attempt, attemptIndex) => (
                              <div key={attempt.id} className='pb-2'>
                                <div className='bg-muted/30 rounded p-2'>
                                  {/* Attempt Header - Always Visible */}
                                  <div
                                    className='mb-2 flex cursor-pointer items-center justify-between gap-2'
                                    onClick={() => toggleAttempt(attempt.id)}
                                  >
                                    <div className='flex min-w-0 flex-1 items-center gap-2'>
                                      <ChevronDown
                                        className={cn(
                                          'h-3 w-3 flex-shrink-0 transition-transform',
                                          !expandedAttempts.has(attempt.id) &&
                                            '-rotate-90'
                                        )}
                                      />
                                      <div
                                        className={cn(
                                          'h-1.5 w-1.5 flex-shrink-0 rounded-full',
                                          attempt.status === 'COMPLETED'
                                            ? 'bg-emerald-500'
                                            : attempt.status === 'IN_PROGRESS'
                                              ? 'animate-pulse bg-amber-500'
                                              : attempt.status === 'SCHEDULED'
                                                ? 'bg-yellow-500'
                                                : (attempt.status as string) ===
                                                    'RESCHEDULED'
                                                  ? 'bg-blue-500'
                                                  : attempt.status === 'FAILED'
                                                    ? 'bg-red-500'
                                                    : attempt.status ===
                                                        'CANCELED'
                                                      ? 'bg-gray-500'
                                                      : 'bg-slate-400'
                                        )}
                                      />
                                      <span className='text-foreground text-xs font-medium'>
                                        Attempt{' '}
                                        {level.attempts.length - attemptIndex}
                                      </span>
                                      <span
                                        className={cn(
                                          'rounded-full px-2 py-1 text-xs font-medium',
                                          attempt.status === 'COMPLETED'
                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                            : attempt.status === 'IN_PROGRESS'
                                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                              : attempt.status === 'SCHEDULED'
                                                ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                                                : (attempt.status as string) ===
                                                    'RESCHEDULED'
                                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                  : attempt.status === 'FAILED'
                                                    ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                    : attempt.status ===
                                                        'CANCELED'
                                                      ? 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
                                                      : 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400'
                                        )}
                                      >
                                        {attempt.status.replace(/_/g, ' ')}
                                      </span>
                                      {attempt.attemptScore && (
                                        <span className='text-xs font-medium text-emerald-600'>
                                          {attempt.attemptScore}
                                        </span>
                                      )}
                                    </div>

                                    {/* Action Buttons - Always Visible on Right */}
                                    <div
                                      className='flex flex-shrink-0 items-center gap-2'
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {/* Cancel Button for Scheduled Screening Attempts */}
                                      {stageType === 'SCREENING' &&
                                        attempt.status === 'SCHEDULED' && (
                                          <CancelReasonPopover
                                            onConfirm={(reason) =>
                                              handleCancelScheduledCall(
                                                attempt.id,
                                                reason
                                              )
                                            }
                                            disabled={
                                              loadingCancel === attempt.id
                                            }
                                            isLoading={
                                              loadingCancel === attempt.id
                                            }
                                          >
                                            <Button
                                              size='sm'
                                              variant='destructive'
                                              disabled={
                                                loadingCancel === attempt.id
                                              }
                                              className='h-7'
                                            >
                                              {loadingCancel === attempt.id ? (
                                                <>
                                                  <Loader2 className='mr-1 h-3 w-3 animate-spin' />
                                                  Cancelling...
                                                </>
                                              ) : (
                                                <>
                                                  <X className='mr-1 h-3 w-3' />
                                                  Cancel
                                                </>
                                              )}
                                            </Button>
                                          </CancelReasonPopover>
                                        )}

                                      {/* Reschedule & Cancel Buttons for Interview Attempts */}
                                      {stageType === 'INTERVIEW' &&
                                        (attempt.status === 'SCHEDULED' ||
                                          attempt.status === 'IN_PROGRESS' ||
                                          (attempt.status as string) ===
                                            'RESCHEDULED') && (
                                          <>
                                            {/* Reschedule Button */}
                                            <Button
                                              size='sm'
                                              variant='outline'
                                              onClick={() => {
                                                setSelectedAttemptId(
                                                  attempt.id
                                                );
                                                setRescheduleDialogOpen(true);
                                              }}
                                              className='h-7'
                                            >
                                              <Calendar className='mr-1 h-3 w-3' />
                                              Reschedule
                                            </Button>

                                            {/* Cancel Button with Popover */}
                                            <CancelInterviewAttemptPopover
                                              attemptId={attempt.id}
                                              onSuccess={onRefresh}
                                            >
                                              <Button
                                                size='sm'
                                                variant='destructive'
                                                className='h-7'
                                              >
                                                <X className='mr-1 h-3 w-3' />
                                                Cancel
                                              </Button>
                                            </CancelInterviewAttemptPopover>
                                          </>
                                        )}
                                    </div>
                                  </div>

                                  {/* Collapsible Attempt Details */}
                                  {expandedAttempts.has(attempt.id) && (
                                    <div className='border-border/50 space-y-2 border-t pt-2'>
                                      <div className='text-muted-foreground flex gap-3 text-xs'>
                                        {attempt.startedAt && (
                                          <span>
                                            {formatDate(attempt.startedAt)}
                                          </span>
                                        )}
                                        {attempt.timeSpentSeconds && (
                                          <span>
                                            {Math.floor(
                                              attempt.timeSpentSeconds / 60
                                            )}
                                            m
                                          </span>
                                        )}
                                        {attempt.completedAt && (
                                          <span>
                                            Completed:{' '}
                                            {formatDate(attempt.completedAt)}
                                          </span>
                                        )}
                                      </div>

                                      {/* Show feedback */}
                                      {attempt.summaryFeedback && (
                                        <div className='bg-muted/50 rounded p-2 text-xs'>
                                          <div className='mb-1 font-medium'>
                                            Feedback
                                          </div>
                                          <div className='text-muted-foreground'>
                                            {formatDatesInText(
                                              attempt.summaryFeedback
                                            )}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                      {/* Stage-specific Action Buttons */}
                      {expandedLevels.has(levelIndex) && (
                        <div className='mt-3 pl-4'>
                          {/* Screening Stage Buttons */}
                          {stageType === 'SCREENING' &&
                            level.status === 'IN_PROGRESS' && (
                              <div className='flex gap-2'>
                                {(() => {
                                  const mostRecentAttempt =
                                    getMostRecentAttempt(level.attempts || []);
                                  const hasActiveAttempt =
                                    mostRecentAttempt &&
                                    (mostRecentAttempt.status === 'SCHEDULED' ||
                                      mostRecentAttempt.status === 'IN_PROGRESS' ||
                                      (mostRecentAttempt.status as string) ===
                                        'RESCHEDULED');

                                  return (
                                    <>
                                      {/* Attempt Screening Button - only show if no attempt is already scheduled/in-progress */}
                                      {!hasActiveAttempt && (
                                        <Button
                                          onClick={() =>
                                            handleAttemptScreening(level.id)
                                          }
                                          disabled={
                                            loadingScreening === level.id
                                          }
                                          size='sm'
                                          className='bg-blue-500 text-white hover:bg-blue-600'
                                        >
                                          {loadingScreening === level.id ? (
                                            <>
                                              <Loader2 className='mr-2 h-3 w-3 animate-spin' />
                                              {t(
                                                'candidateReports.stageDetailsDialog.timeline.status.processing'
                                              )}
                                            </>
                                          ) : (
                                            t(
                                              'candidateReports.stageDetailsDialog.timeline.buttons.attemptScreening'
                                            )
                                          )}
                                        </Button>
                                      )}
                                    </>
                                  );
                                })()}
                              </div>
                            )}

                          {/* Assessment Stage Buttons */}
                          {stageType === 'ASSESSMENT' &&
                            level.status === 'IN_PROGRESS' && (
                              <>
                                {!assessmentCandidateId && !assessmentStarted ? (
                                  <div className='flex flex-col items-start gap-1'>
                                    <Button
                                      onClick={() =>
                                        handleAddCandidate(candidateId)
                                      }
                                      disabled={loadingAssessment}
                                      size='sm'
                                      className='bg-blue-500 text-white hover:bg-blue-600'
                                    >
                                      {loadingAssessment ? (
                                        <>
                                          <Loader2 className='mr-2 h-3 w-3 animate-spin' />
                                          {t(
                                            'candidateReports.stageDetailsDialog.timeline.status.starting'
                                          )}
                                        </>
                                      ) : (
                                        t(
                                          'candidateReports.stageDetailsDialog.timeline.buttons.startAssessment'
                                        )
                                      )}
                                    </Button>
                                    {assessmentError && (
                                      <p className='text-destructive flex items-center gap-1 text-xs'>
                                        <AlertCircle className='h-3 w-3' />
                                        {assessmentError}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <div className='text-primary text-xs font-medium'>
                                    {t(
                                      'candidateReports.stageDetailsDialog.timeline.status.assessmentStarted'
                                    )}
                                  </div>
                                )}
                              </>
                            )}

                          {/* Interview Stage Buttons */}
                          {stageType === 'INTERVIEW' &&
                            (level.status === 'IN_PROGRESS' ||
                              level.status === 'FAILED') &&
                            (() => {
                              const mostRecentAttempt = getMostRecentAttempt(
                                level.attempts || []
                              );
                              const hasActiveAttempt =
                                mostRecentAttempt &&
                                (mostRecentAttempt.status === 'SCHEDULED' ||
                                  mostRecentAttempt.status === 'IN_PROGRESS' ||
                                  (mostRecentAttempt.status as string) ===
                                    'RESCHEDULED');

                              // Only show schedule button if there's no active attempt
                              if (!hasActiveAttempt) {
                                return (
                                  <ScheduleInterviewDialog
                                    candidateId={Number(candidateId)}
                                    jobId={jobId}
                                    onSuccess={onRefresh}
                                  >
                                    <Button
                                      size='sm'
                                      className='bg-blue-500 text-white hover:bg-blue-600'
                                    >
                                      <Plus className='mr-2 h-3 w-3' />
                                      {t(
                                        'candidateReports.stageDetailsDialog.timeline.buttons.scheduleInterview'
                                      )}
                                    </Button>
                                  </ScheduleInterviewDialog>
                                );
                              }
                              return null;
                            })()}

                          {/* Offer Stage Buttons */}
                          {stageType === 'OFFER' &&
                            (level.status === 'IN_PROGRESS' ? (
                              <Button
                                onClick={handleSendOffer}
                                disabled={loadingOffer}
                                size='sm'
                                className='bg-blue-500 text-white hover:bg-blue-600'
                              >
                                {loadingOffer ? (
                                  <>
                                    <Loader2 className='mr-2 h-3 w-3 animate-spin' />
                                    {t(
                                      'candidateReports.stageDetailsDialog.timeline.status.sending'
                                    )}
                                  </>
                                ) : (
                                  t(
                                    'candidateReports.stageDetailsDialog.timeline.buttons.sendOffer'
                                  )
                                )}
                              </Button>
                            ) : level.status === 'COMPLETED' ? (
                              <div className='text-primary flex items-center gap-2 text-xs font-medium'>
                                {t(
                                  'candidateReports.stageDetailsDialog.timeline.status.offerSent'
                                )}
                              </div>
                            ) : null)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Empty State */}
      {levelItems.length === 0 && (
        <div className='text-muted-foreground py-8 text-center'>
          <History className='mx-auto mb-2 h-8 w-8 opacity-50' />
          <p className='text-sm'>No activity yet</p>
        </div>
      )}

      {/* Reschedule Interview Attempt Dialog */}
      <RescheduleInterviewAttemptDialog
        attemptId={selectedAttemptId}
        open={rescheduleDialogOpen}
        onOpenChange={setRescheduleDialogOpen}
        onSuccess={() => {
          setSelectedAttemptId(null);
          onRefresh?.();
        }}
      />
    </div>
  );
}
