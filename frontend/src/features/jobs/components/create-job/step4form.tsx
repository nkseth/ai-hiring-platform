'use client';

import React, { useState, useEffect } from 'react';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage
} from '@/components/ui/form';
import { AssessmentCombobox } from '@/components/ui/combobox/assessment-combobox';
import { Target } from 'lucide-react';
import { toast } from 'sonner';
import { getHiringFlowStages } from '@/lib/actions/hiring-flow';
import { useTranslation } from '@/components/providers/i18n-provider';

interface Step4FormProps {
  form: any; // react-hook-form instance
}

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

export const Step4Form: React.FC<Step4FormProps> = ({ form }) => {
  const { t } = useTranslation();
  const [hasActiveAssessmentStage, setHasActiveAssessmentStage] = useState(false);

  const watchedHiringFlow = form.watch('orgHiringFlowId');
  const watchedAssessmentId = form.watch('assessmentId');

  // Validate assessment field when requirement changes
  useEffect(() => {
    if (hasActiveAssessmentStage && (!watchedAssessmentId || watchedAssessmentId === 0)) {
      // Trigger validation for assessment field when it becomes required
      form.trigger('assessmentId');
    }
  }, [hasActiveAssessmentStage, watchedAssessmentId, form]);

  // Fetch hiring flow stages when hiring flow changes
  useEffect(() => {
    const fetchStages = async () => {
      if (!watchedHiringFlow || watchedHiringFlow === '') {
        setHasActiveAssessmentStage(false);
        form.setValue('assessmentRequired', false);
        return;
      }

      try {
        const response = await getHiringFlowStages(watchedHiringFlow);
        const stages = response || [];
        
        // Check if assessment stage is active
        const assessmentStageActive = stages.some((stage: HiringStage) =>
          stage.stageType === 'ASSESSMENT'
        );
        
        setHasActiveAssessmentStage(assessmentStageActive);
        
        // Set the hidden field for Zod validation
        form.setValue('assessmentRequired', assessmentStageActive);
        
        // Clear assessment selection if no assessment stage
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
  }, [watchedHiringFlow, form]);

  // If no assessment stage, show a message
  if (!hasActiveAssessmentStage) {
    return (
      <div className="text-center py-8">
        <Target className="mx-auto h-12 w-12 text-muted-foreground/40" />
        <h4 className="mt-4 text-lg font-medium text-foreground">{t('jobs.noAssessmentRequired')}</h4>
        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
          {t('jobs.noAssessmentRequiredDescription')}
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Assessment Selection */}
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
              <FormLabel className={`text-base font-medium ${fieldState.error ? 'text-destructive' : ''}`}>
                {t('jobs.assessmentLabel')}
              </FormLabel>
              <FormControl>
                <AssessmentCombobox
                  value={field.value || undefined}
                  onValueChange={(value) => {
                    field.onChange(value);
                    // Clear validation errors when a value is selected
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
    </div>
  );
};