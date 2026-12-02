'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import { AssessmentCombobox } from '@/components/ui/combobox/assessment-combobox';
import { fetchHiringFlow } from '@/lib/actions/metadata';
import { getHiringFlowStages } from '@/lib/actions/hiring-flow';
import type { HiringFlow } from '@/types/hiring-flow';
import { ViewHiringFlow } from '@/components/ui/hiring-flow/view-hiring-flow';
import { Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { toast } from 'sonner';
import { DraftFormProps } from '../types';
import { Skeleton } from '@/components/ui/skeleton';

interface HiringFlowLevel {
  id: number;
  screeningStageOption: string;
  interviewStageOption: string;
  assessmentStageOption: string;
  levelName: string;
  levelDescription: string;
  levelType: string;
  levelStatus: string;
  levelOrder: number;
}

interface HiringStage {
  id: number;
  stageName: string;
  stageOrder: number;
  stageType: 'SOURCING' | 'SCREENING' | 'ASSESSMENT' | 'INTERVIEW' | 'OFFER' | 'HIRING';
  hiringFlowLevel: HiringFlowLevel[];
}

export const WorkflowStep: React.FC<DraftFormProps> = ({ form, job }) => {
  const { t } = useTranslation();
  const [hiringFlows, setHiringFlows] = useState<HiringFlow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [hasActiveAssessmentStage, setHasActiveAssessmentStage] = useState(false);
  const watchedHiringFlow = form.watch('hiringFlow');
  const watchedOrgHiringFlowId = form.watch('orgHiringFlowId');

  // Fetch hiring flows on component mount
  useEffect(() => {
    const loadHiringFlows = async () => {
      try {
        setIsLoading(true);
        setHasError(false);
        const response = await fetchHiringFlow();
        const flows = response.data || [];
        setHiringFlows(flows);
        
        // Set default hiring flow if orgHiringFlowId exists in job
        if (job?.orgHiringFlowId && flows.length > 0) {
          const defaultFlow = flows.find((f: HiringFlow) => f.id === job.orgHiringFlowId);
          if (defaultFlow && !watchedHiringFlow) {
            form.setValue('hiringFlow', defaultFlow.name);
            form.setValue('orgHiringFlowId', defaultFlow.id);
          }
        }
      } catch (error) {
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };

    loadHiringFlows();
  }, [job, form, watchedHiringFlow]);

  // Fetch hiring flow stages when hiring flow changes
  useEffect(() => {
    const fetchStages = async () => {
      if (!watchedOrgHiringFlowId) {
        setHasActiveAssessmentStage(false);
        form.setValue('assessmentRequired', false);
        return;
      }

      try {
        const response = await getHiringFlowStages(watchedOrgHiringFlowId);
        const stages = response || [];
        
        const assessmentStageActive = stages.some((stage: HiringStage) =>
          stage.stageType === 'ASSESSMENT'
        );
        
        setHasActiveAssessmentStage(assessmentStageActive);
        form.setValue('assessmentRequired', assessmentStageActive);
        
        if (!assessmentStageActive) {
          form.setValue('assessmentId', undefined);
        }
        
      } catch (error) {
        setHasActiveAssessmentStage(false);
        form.setValue('assessmentRequired', false);
        toast.error('Failed to load hiring flow stages');
      }
    };

    fetchStages();
  }, [watchedOrgHiringFlowId, form]);

  // Memoize selected hiring flow
  const selectedHiringFlow = useMemo(() => {
    if (!watchedHiringFlow || hiringFlows.length === 0) return null;
    return hiringFlows.find((f) => f.name === watchedHiringFlow) || null;
  }, [watchedHiringFlow, hiringFlows]);

  useEffect(() => {
    if (selectedHiringFlow) {
      form.setValue('orgHiringFlowId', selectedHiringFlow.id);
      
      const hasAssessment = selectedHiringFlow.hiringFlowStages?.some(stage => 
        stage.stageType === 'ASSESSMENT'
      );
      
      if (!hasAssessment) {
        form.setValue('assessmentId', undefined);
        form.setValue('assessmentRequired', false);
        form.clearErrors('assessmentId');
        form.clearErrors('assessmentRequired');
      } else {
        form.setValue('assessmentRequired', true);
      }
    } else {
      form.setValue('orgHiringFlowId', 0);
      form.setValue('assessmentId', undefined);
      form.setValue('assessmentRequired', false);
      form.clearErrors('assessmentId');
      form.clearErrors('assessmentRequired');
    }
  }, [selectedHiringFlow, form]);

  const fetchHiringFlowOptions = async (search?: string) => {
    try {
      const filtered = hiringFlows.filter(
        (flow) =>
          flow.isActive &&
          (!search || flow.name.toLowerCase().includes(search.toLowerCase()))
      );

      return {
        data: filtered.map((flow) => ({
          id: flow.id,
          name: flow.name,
          isActive: flow.isActive
        }))
      };
    } catch (error) {
      return { data: [] };
    }
  };

  return (
    <div className='space-y-6'>
      {/* Hiring Flow Selection */}
      {isLoading ? (
        <div className='space-y-3'>
          <Skeleton className='h-4 w-32' />
          <Skeleton className='h-10 w-full' />
          <Skeleton className='h-3 w-full max-w-md' />
        </div>
      ) : (
        <FormField
          control={form.control}
          name='hiringFlow'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('hiringFlow.title')} *</FormLabel>
              <FormControl>
                <MetadataCombobox
                  value={field.value ?? ''}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) {
                      form.clearErrors('hiringFlow');
                      
                      const selectedFlow = hiringFlows.find(f => f.name === value);
                      if (selectedFlow) {
                        form.setValue('orgHiringFlowId', selectedFlow.id);
                        form.clearErrors('orgHiringFlowId');
                        
                        const hasAssessment = selectedFlow.hiringFlowStages?.some(stage => 
                          stage.stageType === 'ASSESSMENT'
                        );
                        
                        if (!hasAssessment) {
                          form.setValue('assessmentId', undefined);
                          form.setValue('assessmentRequired', false);
                          form.clearErrors('assessmentId');
                          form.clearErrors('assessmentRequired');
                        } else {
                          form.setValue('assessmentRequired', true);
                        }
                      }
                    } else {
                      form.setValue('assessmentId', undefined);
                      form.setValue('assessmentRequired', false);
                      form.clearErrors('assessmentId');
                      form.clearErrors('assessmentRequired');
                    }
                  }}
                  placeholder={t('jobs.hiringFlowPlaceholder')}
                  searchPlaceholder={t('jobs.searchHiringFlows')}
                  fetchOptions={fetchHiringFlowOptions}
                  error={!!form.formState.errors.hiringFlow}
                />
              </FormControl>
              <p className='text-xs text-muted-foreground mt-1.5'>
                {t('jobs.hiringFlowDescription')}
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {/* Assessment Selection - Only shown if hiring flow has assessment stage */}
      {hasActiveAssessmentStage && !isLoading && (
        <div className='space-y-4'>
          <div className='bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 rounded-lg p-4'>
            <p className='text-sm text-blue-800 dark:text-blue-200'>
              <span className='font-medium'>{t('jobs.assessmentRequired')}</span> {t('jobs.assessmentRequiredDescription')}
            </p>
          </div>
          
          <FormField
            control={form.control}
            name='assessmentId'
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel className={fieldState.error ? 'text-destructive' : ''}>
                  {t('jobs.assessmentLabel')}
                </FormLabel>
                <FormControl>
                  <AssessmentCombobox
                    value={field.value ?? null}
                    onValueChange={(value) => {
                      field.onChange(value);
                      if (value) {
                        form.clearErrors('assessmentId');
                      }
                    }}
                    placeholder={t('jobs.assessmentPlaceholder')}
                    searchPlaceholder={t('jobs.searchAssessments')}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      )}

      {/* Hiring Flow Preview */}
      <div className='space-y-3'>
        <h4 className='text-sm font-medium'>{t('jobs.workflowPreview')}</h4>
        
        {isLoading ? (
          <div className='bg-card/50 border rounded-lg p-6 space-y-4'>
            <div className='space-y-3'>
              <Skeleton className='h-6 w-48' />
              <Skeleton className='h-4 w-full max-w-md' />
            </div>
            <div className='flex gap-4 mt-6'>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className='flex-1 space-y-2'>
                  <Skeleton className='h-20 w-full' />
                  <Skeleton className='h-4 w-3/4 mx-auto' />
                </div>
              ))}
            </div>
          </div>
        ) : selectedHiringFlow ? (
          <div className='bg-card/50 border rounded-lg p-6'>
            <ViewHiringFlow
              hiringFlow={selectedHiringFlow}
              className='border-0 p-4'
            />
          </div>
        ) : watchedHiringFlow ? (
          <div className='bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-6 text-center'>
            <p className='text-amber-800 dark:text-amber-200 text-sm'>
              No hiring flow data available for the selected flow.
            </p>
          </div>
        ) : (
          <div className='min-h-[300px] flex items-center justify-center bg-muted/20 border border-dashed border-muted-foreground/25 rounded-lg'>
            <div className='w-full max-w-md space-y-6 text-center p-6'>
              {isLoading ? (
                <div className='space-y-4'>
                  <div className='w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto'>
                    <Loader2 className='h-6 w-6 animate-spin text-primary' />
                  </div>
                  <div className='space-y-2'>
                    <h3 className='text-foreground font-semibold'>Loading Hiring Flows</h3>
                    <p className='text-muted-foreground text-sm'>
                      Please wait while we fetch available hiring flows...
                    </p>
                  </div>
                </div>
              ) : hasError ? (
                <div className='space-y-4'>
                  <div className='w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mx-auto'>
                    <svg className='w-6 h-6 text-destructive' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M6 18L18 6M6 6l12 12' />
                    </svg>
                  </div>
                  <div className='space-y-2'>
                    <h3 className='text-foreground font-semibold'>Error Loading Flows</h3>
                    <p className='text-muted-foreground text-sm'>
                      Unable to load hiring flows. Please refresh or try again later.
                    </p>
                  </div>
                </div>
              ) : hiringFlows.length === 0 ? (
                <div className='space-y-4'>
                  <div className='w-12 h-12 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center mx-auto'>
                    <svg className='w-6 h-6 text-amber-600 dark:text-amber-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z' />
                    </svg>
                  </div>
                  <div className='space-y-3'>
                    <div className='space-y-1'>
                      <h3 className='text-foreground font-semibold'>No Hiring Flows Available</h3>
                      <p className='text-muted-foreground text-sm'>
                        You need to create a hiring flow before setting up this job.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className='space-y-4'>
                  <div className='w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto'>
                    <svg className='w-6 h-6 text-blue-600 dark:text-blue-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' />
                    </svg>
                  </div>
                  <div className='space-y-2'>
                    <h3 className='text-foreground font-semibold'>Select a Hiring Flow</h3>
                    <p className='text-muted-foreground text-sm'>
                      Choose a hiring flow from the dropdown to view its details.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
