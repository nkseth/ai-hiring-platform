'use client';

import type React from 'react';
import { useState, useMemo, useEffect } from 'react';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import { fetchHiringFlow } from '@/lib/actions/metadata';
import type { HiringFlow } from '@/types/hiring-flow';
import { ViewHiringFlow } from '@/components/ui/hiring-flow/view-hiring-flow';
import { Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

interface Step3FormProps {
  form: any;
  setHasAssessmentStage?: React.Dispatch<React.SetStateAction<boolean>>;
}

export const Step3Form: React.FC<Step3FormProps> = ({ form, setHasAssessmentStage }) => {
  const { t } = useTranslation();
  const [hiringFlows, setHiringFlows] = useState<HiringFlow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const watchedHiringFlow = form.watch('hiringFlow');

  // Fetch hiring flows on component mount
  useEffect(() => {
    const loadHiringFlows = async () => {
      try {
        setIsLoading(true);
        setHasError(false);
        const response = await fetchHiringFlow();
        const flows = response.data || [];
        setHiringFlows(flows);
      } catch (error) {
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };

    loadHiringFlows();
  }, []);

  // Memoize selected hiring flow to avoid unnecessary re-renders
  const selectedHiringFlow = useMemo(() => {
    if (!watchedHiringFlow || hiringFlows.length === 0) return null;
    return hiringFlows.find((f) => f.name === watchedHiringFlow) || null;
  }, [watchedHiringFlow, hiringFlows]);

  useEffect(() => {
    if (selectedHiringFlow) {
      form.setValue('orgHiringFlowId', selectedHiringFlow.id);
      
      // Check if the hiring flow has an assessment stage
      const hasAssessment = selectedHiringFlow.hiringFlowStages?.some(stage => 
        stage.stageType === 'ASSESSMENT'
      );
      
      // Update parent component about assessment stage
      if (setHasAssessmentStage) {
        setHasAssessmentStage(hasAssessment || false);
      }
      
      // Clear assessment-related fields and errors if no assessment stage
      if (!hasAssessment) {
        form.setValue('assessmentId', undefined);
        form.setValue('assessmentRequired', false);
        form.clearErrors('assessmentId');
        form.clearErrors('assessmentRequired');
      } else {
        form.setValue('assessmentRequired', true);
      }
    } else {
      form.setValue('orgHiringFlowId', undefined);
      
      // Clear assessment stage when no hiring flow is selected
      if (setHasAssessmentStage) {
        setHasAssessmentStage(false);
      }
      
      // Clear assessment-related fields and errors
      form.setValue('assessmentId', undefined);
      form.setValue('assessmentRequired', false);
      form.clearErrors('assessmentId');
      form.clearErrors('assessmentRequired');
    }
  }, [selectedHiringFlow, form, setHasAssessmentStage]);
  // Optimized fetch function that uses cached results
  const fetchHiringFlowOptions = async (search?: string) => {
    try {
      // Use cached data since we fetch on mount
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
      // Error handling - return empty data
      return { data: [] };
    }
  };

  return (
    <div className='space-y-8'>
      {/* Hiring Flow Selection */}
      <div className="space-y-4">
        <FormField
          control={form.control}
          name='hiringFlow'
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm">{t('hiringFlow.title')} *</FormLabel>
              <FormControl>
                <MetadataCombobox
                  value={field.value ?? ''}
                  onValueChange={(value) => {
                    field.onChange(value);
                    // Clear validation error when a hiring flow is selected
                    if (value) {
                      form.clearErrors('hiringFlow');
                      
                      // Also set the orgHiringFlowId based on the selected hiring flow
                      const selectedFlow = hiringFlows.find(f => f.name === value);
                      if (selectedFlow) {
                        form.setValue('orgHiringFlowId', selectedFlow.id);
                        form.clearErrors('orgHiringFlowId');
                        
                        // Check if the hiring flow has an assessment stage
                        const hasAssessment = selectedFlow.hiringFlowStages?.some(stage => 
                          stage.stageType === 'ASSESSMENT'
                        );
                        
                        // Update parent component about assessment stage
                        if (setHasAssessmentStage) {
                          setHasAssessmentStage(hasAssessment || false);
                        }
                        
                        // Clear assessment-related fields and errors if no assessment stage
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
                      // Clear assessment stage when no hiring flow is selected
                      if (setHasAssessmentStage) {
                        setHasAssessmentStage(false);
                      }
                      
                      // Clear assessment-related fields and errors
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
              <p className="text-xs text-muted-foreground">
                {t('jobs.hiringFlowDescription')}
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Hiring Flow Preview */}
      <div className="space-y-4">
        <h4 className="text-base font-medium text-foreground">{t('jobs.workflowPreview')}</h4>
        
        {selectedHiringFlow ? (
          <div className="bg-card/50 border border-border/50 rounded-lg p-6">
            <ViewHiringFlow
              hiringFlow={selectedHiringFlow}
              className='border-0 p-0'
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
                /* Loading state */
                <div className='space-y-4'>
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                    <Loader2 className='h-6 w-6 animate-spin text-primary' />
                  </div>
                  <div className="space-y-2">
                    <h3 className='text-foreground font-semibold'>Loading Hiring Flows</h3>
                    <p className='text-muted-foreground text-sm'>
                      Please wait while we fetch available hiring flows for your organization...
                    </p>
                  </div>
                </div>
              ) : hasError ? (
                /* Error state */
                <div className='space-y-4'>
                  <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
                    <svg className="w-6 h-6 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <div className="space-y-2">
                    <h3 className='text-foreground font-semibold'>Error Loading Flows</h3>
                    <p className='text-muted-foreground text-sm'>
                      Unable to load hiring flows. Please refresh the page or try again later.
                    </p>
                  </div>
                </div>
              ) : hiringFlows.length === 0 ? (
                /* No flows available */
                <div className='space-y-4'>
                  <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center mx-auto">
                    <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                  <div className='space-y-3'>
                    <div className="space-y-1">
                      <h3 className='text-foreground font-semibold'>No Hiring Flows Available</h3>
                      <p className='text-muted-foreground text-sm'>
                        You need to create a hiring flow before creating a job position.
                      </p>
                    </div>
                    <div className='bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4'>
                      <p className='text-amber-800 dark:text-amber-200 text-sm font-medium'>
                        Hiring flows define the interview stages, evaluation criteria, and recruitment process for your job positions.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Default no selection state */
                <div className='space-y-4'>
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <div className="space-y-2">
                    <h3 className='text-foreground font-semibold'>Select a Hiring Flow</h3>
                    <p className='text-muted-foreground text-sm'>
                      Choose a hiring flow from the dropdown above to view its recruitment stages and workflow details.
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
