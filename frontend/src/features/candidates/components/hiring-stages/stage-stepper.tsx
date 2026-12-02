'use client';

import React, { useState, useMemo } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { StageCircle } from './stage-circle';
import { StageLabel } from './stage-label';
import { StageDetailsDialog } from './stage-details-dialog';
import { LevelCircles } from './level-circles';
import { asLevelProgressItems } from '@/lib/candidate-helper';
import { MoveCandidateDialog } from './move-candidate-dialog';
import { Button } from '@/components/ui/button';
import { FastForwardIcon } from 'lucide-react';

import type { Candidate, StageStatus, LevelProgressItem } from '@/types/candidate';
import { useCandidateProcessingStore } from '@/store/candidate-processing-store';

// Simplified Level Circles component for optimized table rendering
const SimplifiedLevelCircles = ({ 
  levels
}: {
  levels: LevelProgressItem[];
}) => {
  if (!levels || levels.length === 0) return null;

  // Count different level statuses for display optimization
  const levelStats = levels.reduce((acc, level) => {
    acc[level.status] = (acc[level.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // If we have many levels, show a condensed view with status summary
  if (levels.length > 6) {
    const completed = levelStats.COMPLETED || 0;
    const inProgress = levelStats.IN_PROGRESS || 0;
    const skipped = levelStats.SKIPPED || 0;
    
    return (
      <div className="flex items-center gap-0.5 text-xs">
        {completed > 0 && (
          <div className="flex items-center gap-0.5 px-1 py-0.5 bg-emerald-50 dark:bg-emerald-900/30 rounded-sm">
            <div className="w-1.5 h-1.5 rounded-sm bg-emerald-500" />
            <span className="text-emerald-700 dark:text-emerald-400 font-medium text-xs">{completed}</span>
          </div>
        )}
        {inProgress > 0 && (
          <div className="flex items-center gap-0.5 px-1 py-0.5 bg-blue-50 dark:bg-blue-900/30 rounded-sm">
            <div className="w-1.5 h-1.5 rounded-sm bg-blue-500 animate-pulse" />
            <span className="text-blue-700 dark:text-blue-400 font-medium text-xs">{inProgress}</span>
          </div>
        )}
        {skipped > 0 && (
          <div className="flex items-center gap-0.5 px-1 py-0.5 bg-amber-50 dark:bg-amber-900/30 rounded-sm">
            <div className="w-1.5 h-1.5 rounded-sm bg-amber-500" />
            <span className="text-amber-700 dark:text-amber-400 font-medium text-xs">{skipped}</span>
          </div>
        )}
      </div>
    );
  }

  // For smaller number of levels, show individual circles with enhanced styling
  return (
    <div className="flex items-center gap-0.5">
      {levels.slice(0, 6).map((level) => { // Limit to 6 levels for table performance
        const isCompleted = level.status === 'COMPLETED';
        const isInProgress = level.status === 'IN_PROGRESS';
        const isSkipped = level.status === 'SKIPPED';
        
        return (
          <div
            key={level.id}
            className={`w-2 h-2 rounded-sm transition-all duration-200 border shadow-sm hover:scale-110 ${
              isCompleted 
                ? 'bg-emerald-500 border-emerald-600 shadow-emerald-500/40' 
                : isInProgress 
                  ? 'bg-blue-500 border-blue-600 shadow-blue-500/40 animate-pulse' 
                  : isSkipped
                    ? 'bg-amber-500 border-amber-600 shadow-amber-500/40'
                    : 'bg-slate-200 dark:bg-slate-600 border-slate-300 dark:border-slate-500'
            }`}
            title={`${level.name}: ${level.status.toLowerCase().replace('_', ' ')}`}
          />
        );
      })}
      {levels.length > 6 && (
        <span className="text-xs text-slate-500 dark:text-slate-400 ml-1 font-medium">+{levels.length - 6}</span>
      )}
    </div>
  );
};

interface StageStepperProps {
  candidateId: string;
  currentStage?: string;
  candidate: Candidate;
  simplified?: boolean; // Add simplified mode for table view
}

// Helper function to extract stage type from event type that might have status suffixes
const extractStageTypeFromEvent = (eventType: string): string => {
  if (!eventType) return '';
  
  const normalized = eventType.trim().toUpperCase();
  
  // Remove status suffixes to get the base stage type
  const statusSuffixes = ['_FAILED', '_RETRYING', '_COMPLETED', '_IN_PROGRESS'];
  for (const suffix of statusSuffixes) {
    if (normalized.endsWith(suffix)) {
      return normalized.slice(0, -suffix.length);
    }
  }
  
  return normalized;
};

// Helper function to check if an event type matches a stage type
const isEventForStage = (eventType: string, stageType: string): boolean => {
  if (!eventType || !stageType) return false;
  
  const baseEventType = extractStageTypeFromEvent(eventType);
  return baseEventType === stageType.trim().toUpperCase();
};

export function StageStepper({
  candidateId,
  candidate,
  simplified = false
}: StageStepperProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Get real-time progress for this candidate - use subscription for reactivity
  const candidateProgress = useCandidateProcessingStore(
    (state) => state.processingCandidates.get(Number(candidateId))
  );

  // Get the stages from candidateProgress.stageProgressItems
  const stages = useMemo(() => {
    if (!candidate.candidateProgress?.stageProgressItems?.length) {
      return [];
    }
    
    // Sort by the predefined stage order to ensure consistent display
    return [...candidate.candidateProgress.stageProgressItems].map(item => ({
        key: String(item.id),
        stageType: item.stageType,
        label: item.name,
        stageItem: item
      }));
  }, [candidate.candidateProgress]);

  const getStageStatus = (stageItem: { id: number; stageType: string; status: StageStatus }): StageStatus => {
    const stageType = stageItem.stageType;
    const isCurrentEventStage =
      stageItem.status === 'IN_PROGRESS' &&
      isEventForStage(candidateProgress?.eventType || '', stageType);
    
    // Handle event stream statuses when they match this stage
    if (isCurrentEventStage && candidateProgress?.status) {
      const eventStatus = candidateProgress.status.trim().toUpperCase();
      
      // Map event stream statuses to StageStatus
      switch (eventStatus) {
        case 'COMPLETED':
          return 'COMPLETED';
        case 'FAILED':
          return 'FAILED';
        case 'RETRYING':
          return 'RETRYING';
        case 'PROCESSING':
          return 'PROCESSING';
        case 'IN_PROGRESS':
          return 'IN_PROGRESS';
        case 'DUPLICATE':
          return 'DUPLICATE';
        case 'LEVEL_FAILED':
          return 'LEVEL_FAILED';
        case 'LEVEL_FAILED_MAX_ATTEMPTS':
          return 'LEVEL_FAILED_MAX_ATTEMPTS';
        case 'STAGE_FAILED':
          return 'STAGE_FAILED';
        case 'STAGE_FAILED_MAX_ATTEMPTS':
          return 'STAGE_FAILED_MAX_ATTEMPTS';
        case 'CANDIDATE_FAILED':
          return 'CANDIDATE_FAILED';
        case 'CANDIDATE_FAILED_MAX_ATTEMPTS':
          return 'CANDIDATE_FAILED_MAX_ATTEMPTS';
        case 'QUEUE_FAILED':
          return 'QUEUE_FAILED';
        case 'QUEUE_DUPLICATE':
          return 'QUEUE_DUPLICATE';
        default:
          // For unknown event statuses, fall back to IN_PROGRESS
          return 'IN_PROGRESS';
      }
    }
    
    // Legacy: Handle special event stream statuses when they are embedded in eventType (backward compatibility)
    if (isCurrentEventStage && candidateProgress?.eventType) {
      const eventType = candidateProgress.eventType.trim().toUpperCase();
      
      // Check if the eventType contains status information (for backward compatibility)
      if (eventType.includes('_FAILED') || eventType.endsWith('_FAILED')) {
        return 'FAILED';
      }
      if (eventType.includes('_RETRYING') || eventType.endsWith('_RETRYING')) {
        return 'RETRYING';
      }
      if (eventType.includes('_COMPLETED') || eventType.endsWith('_COMPLETED')) {
        return 'COMPLETED';
      }
      if (eventType.includes('_DUPLICATE') || eventType.endsWith('_DUPLICATE')) {
        return 'DUPLICATE';
      }
    }
    
    // Always return COMPLETED if the stage is completed in the database
    if (stageItem?.status === 'COMPLETED') {
      return 'COMPLETED';
    }
    
    // Only return IN_PROGRESS if not completed and real-time event matches (for backward compatibility)
    if (isCurrentEventStage) {
      return 'IN_PROGRESS';
    }
    
    return stageItem?.status || 'NOT_STARTED';
  };

  // Function to get level progress items for a stage
  const getStageLevels = (stageItem: Parameters<typeof asLevelProgressItems>[0]): LevelProgressItem[] => {
    return asLevelProgressItems(stageItem);
  };

  const getStageScore = (stageItem: { stageScore?: string | number | null }): string | null => {
    const score = stageItem?.stageScore;
    if (score !== null && score !== undefined) {
      // Convert to string and add % if it's a number
      if (typeof score === 'number') {
        return `${score}%`;
      }
      // If it's already a string, return as is
      if (typeof score === 'string') {
        return score;
      }
    }
    
    return null;
  };

  const handleStageClick = (stageItem: { id: number; stageType: string; status: StageStatus }) => {
    if (stageItem.stageType === 'HIRING') {
      return;
    }

    const status = getStageStatus(stageItem);
    if (status !== 'NOT_STARTED') {
      setSelectedStageId(stageItem.id);
      setDialogOpen(true);
    }
  };

  const handleMoveCandidateForward = () => {
    setModalOpen(true);
  };

  // Get the next stage/level for display in dialog
  const getNextStage = () => {
    const stageItems = candidate.candidateProgress?.stageProgressItems;
    if (!stageItems?.length) return null;

    const currentStageIndex = stageItems.findIndex(stage => stage.status === 'IN_PROGRESS');
    if (currentStageIndex < 0) return null;

    const nextStage = stageItems[currentStageIndex + 1];
    if (!nextStage) return null;

    return {
      key: nextStage.stageType,
      label: nextStage.name,
      isLevel: false
    };
  };

  const nextStage = getNextStage();

  // Check if we can move forward
  const canMoveForward = () => {
    const stageItems = candidate.candidateProgress?.stageProgressItems;
    if (!stageItems?.length) return false;

    const currentStageIndex = stageItems.findIndex(stage => stage.status === 'IN_PROGRESS');
    if (currentStageIndex < 0) return false;

    const currentStage = stageItems[currentStageIndex];
    const nextStageExists = currentStageIndex < stageItems.length - 1;
    return currentStage.stageType === 'HIRING' || nextStageExists;
  };

  const getCurrentStageIndex = () => {
    const completedStages =
      candidate.candidateProgress?.stageProgressItems?.filter(
        (item) => item.status === 'COMPLETED'
      ).length || 0;

    const processingStageItem =
      candidate.candidateProgress?.stageProgressItems?.find(
        (item) => item.status === 'IN_PROGRESS'
      );

    if (processingStageItem) {
      const processingIndex = stages.findIndex(
        (stage) => stage.stageItem.id === processingStageItem.id
      );
      return processingIndex >= 0 ? processingIndex : completedStages;
    }

    return completedStages;
  };

  const currentStageIndex = getCurrentStageIndex();

  // If no stages are present, display a placeholder or return null
  if (!stages.length) {
    return (
      <div className="flex items-center justify-center p-6 text-muted-foreground">
        No hiring stages available for this candidate.
      </div>
    );
  }

  // Simplified mode for table view - compact horizontal layout
  if (simplified) {
    const statuses = stages.map((s) => ({ label: s.label, status: getStageStatus(s.stageItem) }));
    const failed = statuses.find((s) => s.status.includes('FAILED') || s.status === 'REJECTED');
    const active = statuses.find((s) => ['IN_PROGRESS', 'PROCESSING', 'RETRYING'].includes(s.status));
    const next = statuses.find((s) => s.status === 'NOT_STARTED');
    const summary = failed
      ? { text: `Failed at ${failed.label}`, tone: 'text-red-700 dark:text-red-300' }
      : active
        ? { text: `${active.label} · ${active.status === 'RETRYING' ? 'Retrying' : 'In progress'}`, tone: 'text-blue-700 dark:text-blue-300' }
        : next
          ? { text: `Next: ${next.label}`, tone: 'text-slate-600 dark:text-slate-400' }
          : { text: 'All stages complete', tone: 'text-emerald-700 dark:text-emerald-300' };
    const done = statuses.filter((s) => s.status === 'COMPLETED').length;

    return (
      <div className="flex flex-col gap-2 py-1">
        <p className={`text-sm font-semibold ${summary.tone}`}>
          {summary.text}
          <span className="text-muted-foreground ml-2 text-xs font-normal">
            {done}/{statuses.length} done
          </span>
        </p>
      <div className="flex">
        {/* Stage circles in horizontal row */}
        {stages.map((stage, index) => {
          const status = getStageStatus(stage.stageItem);
          const stageKey = stage.stageType;
          
          const isProcessingStage = !!(
            stage.stageItem.status === 'IN_PROGRESS' &&
            candidateProgress?.eventType &&
            isEventForStage(candidateProgress.eventType, stageKey) &&
            candidateProgress?.progress !== undefined &&
            // Don't show processing animation if the event stream status indicates completion or any failure
            (!candidateProgress.status || 
             !['COMPLETED', 'FAILED', 'LEVEL_FAILED', 'LEVEL_FAILED_MAX_ATTEMPTS', 
               'STAGE_FAILED', 'STAGE_FAILED_MAX_ATTEMPTS', 'CANDIDATE_FAILED', 
               'CANDIDATE_FAILED_MAX_ATTEMPTS', 'QUEUE_FAILED', 'DUPLICATE', 
               'QUEUE_DUPLICATE'].includes(candidateProgress.status.trim().toUpperCase()))
          );
          
          let progress = 0;
          if (status === 'COMPLETED') {
            progress = 100;
          } else if (status === 'FAILED' || status === 'LEVEL_FAILED' || status === 'LEVEL_FAILED_MAX_ATTEMPTS' ||
                     status === 'STAGE_FAILED' || status === 'STAGE_FAILED_MAX_ATTEMPTS' ||
                     status === 'CANDIDATE_FAILED' || status === 'CANDIDATE_FAILED_MAX_ATTEMPTS' ||
                     status === 'QUEUE_FAILED') {
            // For failed stages, show the progress where it failed
            progress = candidateProgress?.progress !== undefined ? 
              Math.max(0, Math.min(100, candidateProgress.progress)) : 0;
          } else if (status === 'RETRYING') {
            // For retrying stages, show the current progress
            progress = candidateProgress?.progress !== undefined ? 
              Math.max(0, Math.min(100, candidateProgress.progress)) : 0;
          } else if (status === 'DUPLICATE' || status === 'QUEUE_DUPLICATE') {
            // For duplicate detection, show 100% since detection is complete
            progress = 100;
          } else if (isProcessingStage && candidateProgress?.progress !== undefined) {
            progress = Math.max(0, Math.min(100, candidateProgress.progress));
          }

          const levels = getStageLevels(stage.stageItem);

          return (
            <div key={stage.key} className="flex items-start">
              {/* Stage circle with level indicator overlay */}
              <div className="flex flex-col items-center">
                {/* Main circle container */}
                <div className="relative">
                  <StageCircle
                    stageType={stage.stageType}
                    stageLabel={stage.label}
                    status={status}
                    stageScore={getStageScore(stage.stageItem)}
                    processingProgress={progress}
                    isProcessingStage={isProcessingStage}
                    onClick={() => handleStageClick(stage.stageItem)}
                  />
                  
                  {/* Level status indicator positioned below the stage circle with more spacing */}
                  {levels.length > 1 && (
                    <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2">
                      <SimplifiedLevelCircles levels={levels} />
                    </div>
                  )}
                </div>
                
                {/* Stage label with better spacing and styling */}
                <div className="mt-3 flex justify-center">
                  <span className={`text-xs font-medium px-2 py-1 rounded-md transition-all duration-200 ${
                    status === 'COMPLETED' 
                      ? 'text-emerald-700 dark:text-emerald-300' 
                      : status === 'IN_PROGRESS' || status === 'PROCESSING'
                      ? 'text-blue-700 dark:text-blue-300'
                      : status === 'FAILED' || status.includes('FAILED')
                      ? 'text-red-700 dark:text-red-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}>
                    {stage.label}
                  </span>
                </div>
              </div>
              
              {/* Connection line at circle center level */}
              {index < stages.length - 1 && (
                <div className="flex items-center" style={{ height: '56px', paddingTop: '0px' }}>
                  <div className="w-6 h-1 bg-slate-300 dark:bg-slate-600 rounded-full mx-3">
                    {status === 'COMPLETED' && (
                      <div className="w-full h-1 bg-emerald-500 rounded-full" />
                    )}
                    {isProcessingStage && progress > 0 && (
                      <div 
                        className="h-1 bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        <StageDetailsDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          candidate={candidate}
          stageProgressId={selectedStageId}
          candidateProgress={
            selectedStageId != null &&
            candidate.candidateProgress?.stageProgressItems?.find((item) => item.id === selectedStageId)?.status === 'IN_PROGRESS'
              ? candidateProgress
              : undefined
          }
        />
      </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className='px-6 py-10'>
        {/* Main container with stages and button */}
        <div className="flex items-center gap-8">
          {/* Connection Status Indicator */}
          {/* {!isConnected && (
            <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg">
              <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
              <span className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                Reconnecting...
              </span>
            </div>
          )} */}
          
          {/* Stages container */}
          <div className="flex-1">
            {/* Progress line and circles */}
            <div className='relative mb-24'>
              {/* Stage circles with progress lines between them */}
              <div className='flex items-center'>
                {stages.map((stage, index) => {
                  const status = getStageStatus(stage.stageItem);
                  const stageKey = stage.stageType;
                  
                  // More robust comparison to handle case differences and whitespace
                  // Ensure it returns a boolean
                  const isProcessingStage = !!(
                    stage.stageItem.status === 'IN_PROGRESS' &&
                    candidateProgress?.eventType &&
                    isEventForStage(candidateProgress.eventType, stageKey) &&
                    candidateProgress?.progress !== undefined &&
                    // Don't show processing animation if the event stream status indicates completion or any failure
                    (!candidateProgress.status || 
                     !['COMPLETED', 'FAILED', 'LEVEL_FAILED', 'LEVEL_FAILED_MAX_ATTEMPTS', 
                       'STAGE_FAILED', 'STAGE_FAILED_MAX_ATTEMPTS', 'CANDIDATE_FAILED', 
                       'CANDIDATE_FAILED_MAX_ATTEMPTS', 'QUEUE_FAILED', 'DUPLICATE', 
                       'QUEUE_DUPLICATE'].includes(candidateProgress.status.trim().toUpperCase()))
                  );
                  
                  const isLastStage = index === stages.length - 1;

                  // For completed stages, always show 100% progress
                  // For in-progress stages, show the actual progress from real-time data
                  // The progress comes from SSE jobUpdate events with format: 
                  // {"jobId":1,"candidateId":18,"eventType":"SOURCING","progressPercent":20,"status":"IN_PROGRESS"}
                  // {"jobId":1,"candidateId":18,"eventType":"SOURCING","progressPercent":100,"status":"COMPLETED"}
                  // {"jobId":1,"candidateId":18,"eventType":"SOURCING","progressPercent":45,"status":"FAILED"}
                  // {"jobId":1,"candidateId":18,"eventType":"SOURCING","progressPercent":15,"status":"RETRYING"}
                  // {"jobId":1,"candidateId":18,"eventType":"SOURCING","progressPercent":80,"status":"LEVEL_FAILED"}
                  
                  // If real-time updates are available, always use them for this stage
                  // even if the database status hasn't been updated yet
                  let progress = 0;
                  
                  if (status === 'COMPLETED') {
                    progress = 100;
                  } else if (status === 'FAILED' || status === 'LEVEL_FAILED' || status === 'LEVEL_FAILED_MAX_ATTEMPTS' ||
                             status === 'STAGE_FAILED' || status === 'STAGE_FAILED_MAX_ATTEMPTS' ||
                             status === 'CANDIDATE_FAILED' || status === 'CANDIDATE_FAILED_MAX_ATTEMPTS' ||
                             status === 'QUEUE_FAILED') {
                    // For failed stages, show the progress where it failed
                    progress = candidateProgress?.progress !== undefined ? 
                      Math.max(0, Math.min(100, candidateProgress.progress)) : 0;
                  } else if (status === 'RETRYING') {
                    // For retrying stages, show the current progress
                    progress = candidateProgress?.progress !== undefined ? 
                      Math.max(0, Math.min(100, candidateProgress.progress)) : 0;
                  } else if (status === 'DUPLICATE' || status === 'QUEUE_DUPLICATE') {
                    // For duplicate detection, show 100% since detection is complete
                    progress = 100;
                  } else if (isProcessingStage && candidateProgress?.progress !== undefined) {
                    // Validate progress is within expected range
                    progress = Math.max(0, Math.min(100, candidateProgress.progress));
                  }

                  return (
                    <div key={stage.key} className='flex flex-1 items-center'>
                      {/* Stage Circle */}
                      <div className='relative z-10'>
                        <StageCircle
                          stageType={stage.stageType}
                          stageLabel={stage.label}
                          status={status}
                          stageScore={getStageScore(stage.stageItem)}
                          processingProgress={progress}
                          isProcessingStage={isProcessingStage}
                          onClick={() => handleStageClick(stage.stageItem)}
                        />
                        {/* Add level circles below stage */}
                        {getStageLevels(stage.stageItem).length > 1 && (
                        <LevelCircles 
                          levels={getStageLevels(stage.stageItem)}
                          stageStatus={status}
                          stageKey={stage.key}
                        />
                        )}
                        {/* Add stage label below levels */}
                        <div className="mt-4 flex justify-center">
                          <span className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-all duration-200 ${
                            status === 'COMPLETED' 
                              ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-900/20' 
                              : status === 'IN_PROGRESS' || status === 'PROCESSING'
                              ? 'text-blue-700 dark:text-blue-300 bg-blue-50/50 dark:bg-blue-900/20'
                              : status === 'FAILED' || status.includes('FAILED')
                              ? 'text-red-700 dark:text-red-300 bg-red-50/50 dark:bg-red-900/20'
                              : 'text-slate-600 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-800/20'
                          }`}>
                            {stage.label}
                          </span>
                        </div>
                      </div>

                      {/* Progress line between stages */}
                      {!isLastStage && (
                        <div className='relative mx-4 flex-1'>
                          {/* Background line with enhanced styling */}
                          <div className='bg-gradient-to-r from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-600 h-2 rounded-full shadow-inner' />

                          {/* Completed progress line with enhanced gradient */}
                          {index < currentStageIndex && (
                            <div className='absolute inset-0 h-2 rounded-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-600 transition-all duration-1000 ease-out shadow-lg shadow-emerald-500/20' />
                          )}

                          {/* In-progress line with enhanced animation */}
                          {index === currentStageIndex - 1 &&
                            status === 'COMPLETED' && (
                              <div className='absolute inset-0 h-2 rounded-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/20'>
                                <div className='absolute inset-0 animate-pulse rounded-full bg-white/40 dark:bg-slate-700/40' />
                                <div className='absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer' />
                              </div>
                            )}

                          {/* Real-time progress line with enhanced styling */}
                          {isProcessingStage && progress > 0 && (
                            <div
                              className='absolute inset-0 h-2 rounded-full bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 transition-all duration-500 ease-out shadow-lg shadow-blue-500/20 overflow-hidden'
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            >
                              <div className='absolute inset-0 animate-pulse rounded-full bg-white/30 dark:bg-slate-700/30' />
                              <div className='absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer' />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Stage labels - enhanced styling */}
            <div className='flex items-center mt-8'>
              {stages.map((stage, index) => {
                const status = getStageStatus(stage.stageItem);
                const isLastStage = index === stages.length - 1;

                return (
                  <div
                    key={`${stage.key}-label`}
                    className='flex flex-1 items-center'
                  >
                    <div className='flex w-16 justify-center'>
                      <StageLabel label={stage.label} status={status} />
                    </div>
                    {!isLastStage && <div className='mx-4 flex-1' />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Move Candidate Forward Button - Right Side */}
          <div className="flex flex-col items-center gap-2">
            <Button 
              onClick={handleMoveCandidateForward} 
              variant='default'
              size="lg"
              className="relative overflow-hidden bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-medium px-6 py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none border-0"
              disabled={!canMoveForward()}
            >
              <div className="flex items-center gap-2">
                <FastForwardIcon className="w-5 h-5" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] hover:translate-x-[100%] transition-transform duration-700" />
            </Button>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium text-center">
              {nextStage ? `Move to ${nextStage.label}` : 'Move Forward'}
            </span>
          </div>
        </div>

        {/* Enhanced Confirmation Dialog */}
        <MoveCandidateDialog
          open={modalOpen}
          onOpenChange={setModalOpen}
          candidateId={candidateId}
          candidateName={candidate.name || `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Unknown Candidate'}
          nextStage={nextStage}
        />

        <StageDetailsDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          candidate={candidate}
          stageProgressId={selectedStageId}
          candidateProgress={
            selectedStageId != null &&
            candidate.candidateProgress?.stageProgressItems?.find((item) => item.id === selectedStageId)?.status === 'IN_PROGRESS'
              ? candidateProgress
              : undefined
          }
        />
      </div>
    </TooltipProvider>
  );
}
