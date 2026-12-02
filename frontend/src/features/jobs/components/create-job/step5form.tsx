'use client';

import React, { useState, useEffect } from 'react';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Zap, Settings, TrendingUp, Target, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { getHiringFlowStages } from '@/lib/actions/hiring-flow';
import { useTranslation } from '@/components/providers/i18n-provider';

interface Step5FormProps {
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

// Map stage types to their corresponding form field names
const STAGE_FIELD_MAP = {
  SOURCING: {
    autoProgress: 'sourcingAutoProgress',
    threshold: 'sourcingThreshold'
  },
  SCREENING: {
    autoProgress: 'screeningAutoProgress',
    threshold: 'screeningThreshold'
  },
  ASSESSMENT: {
    autoProgress: 'assessmentAutoProgress',
    threshold: 'assessmentThreshold'
  },
  INTERVIEW: {
    autoProgress: 'InterviewAutoProgress',
    threshold: 'InterviewThreshold'
  }
} as const;

// Stage type display names and descriptions
const STAGE_INFO = {
  SOURCING: {
    name: 'Sourcing',
    description: 'Initial candidate identification and collection',
    icon: Target
  },
  SCREENING: {
    name: 'Screening',
    description: 'Resume review and initial qualification',
    icon: Settings
  },
  ASSESSMENT: {
    name: 'Assessment',
    description: 'Skills evaluation and testing',
    icon: TrendingUp
  },
  INTERVIEW: {
    name: 'Interview',
    description: 'Face-to-face candidate evaluation',
    icon: Clock
  }
} as const;

export const Step5Form: React.FC<Step5FormProps> = ({ form }) => {
  const { t } = useTranslation();
  const [activeStages, setActiveStages] = useState<HiringStage[]>([]);

  const watchedHiringFlow = form.watch('orgHiringFlowId');

  // Fetch hiring flow stages when hiring flow changes
  useEffect(() => {
    const fetchStages = async () => {
      if (!watchedHiringFlow || watchedHiringFlow === '') {
        setActiveStages([]);
        return;
      }

      try {
        const response = await getHiringFlowStages(watchedHiringFlow);
        const stages = response || [];
        
        // Filter stages with active levels (excluding OFFER and HIRING stages from autoprogression)
        const stagesWithActiveLevel = stages.filter((stage: HiringStage) =>
          ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'].includes(stage.stageType)
        );
        
        // Sort by stage order
        stagesWithActiveLevel.sort((a: HiringStage, b: HiringStage) => a.stageOrder - b.stageOrder);
        
        setActiveStages(stagesWithActiveLevel);
        
      } catch (error) {
        setActiveStages([]);
        toast.error('Failed to load hiring flow stages');
      }
    };

    fetchStages();
  }, [watchedHiringFlow, form]);

  if (!watchedHiringFlow || activeStages.length === 0) {
    return (
      <div className="text-center py-12">
        <Zap className="mx-auto h-12 w-12 text-muted-foreground/40" />
        <h3 className="mt-4 text-lg font-medium text-foreground">{t('jobs.noStagesAvailable')}</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
          {!watchedHiringFlow 
            ? t('jobs.selectHiringFlowFirst')
            : t('jobs.noEligibleStages')}
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>

      {/* Info Card */}
      <div className='bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 rounded-xl p-4'>
        <div className='flex items-start space-x-3'>
          <div className='bg-blue-100 dark:bg-blue-900/30 rounded-full p-2 flex-shrink-0'>
            <TrendingUp className='h-4 w-4 text-blue-600 dark:text-blue-400' />
          </div>
          <div>
            <h4 className='font-medium text-blue-900 dark:text-blue-100 text-sm'>
              {t('jobs.howAutoprogressionWorks')}
            </h4>
            <p className='text-sm text-blue-800 dark:text-blue-200 mt-1'>
              {t('jobs.autoprogressionDescription')}
            </p>
          </div>
        </div>
      </div>

      {/* Stage Cards */}
      <div className='space-y-4'>
        {activeStages.map((stage) => {
          const stageConfig = STAGE_FIELD_MAP[stage.stageType as keyof typeof STAGE_FIELD_MAP];
          const stageInfo = STAGE_INFO[stage.stageType as keyof typeof STAGE_INFO];
          
          if (!stageConfig || !stageInfo) return null;

          const IconComponent = stageInfo.icon;
          const isAutoProgressEnabled = form.watch(stageConfig.autoProgress as any);

          return (
            <div key={stage.id} className='bg-card border rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow'>
              {/* Stage Header */}
              <div className='flex items-center justify-between mb-4'>
                <div className='flex items-center space-x-4'>
                  <div className='bg-primary/10 dark:bg-primary/20 rounded-full p-3'>
                    <IconComponent className='h-5 w-5 text-primary' />
                  </div>
                  <div>
                    <h4 className='font-semibold text-foreground text-base'>
                      {stageInfo.name}
                    </h4>
                    <p className='text-sm text-muted-foreground'>
                      {stageInfo.description}
                    </p>
                    <div className='flex items-center space-x-2 mt-1'>
                      <span className='text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium'>
                        Stage {stage.stageOrder}
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Toggle Switch */}
                <FormField
                  control={form.control}
                  name={stageConfig.autoProgress as any}
                  render={({ field }) => (
                    <FormItem className='flex items-center space-x-3'>
                      <FormLabel className='text-sm font-medium text-foreground cursor-pointer'>
                        Enable Autoprogression
                      </FormLabel>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className='data-[state=checked]:bg-primary'
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              {/* Threshold Input - Only show when autoprogression is enabled */}
              {isAutoProgressEnabled && (
                <div className='bg-muted/30 border border-border/50 rounded-lg p-4 ml-16'>
                  <FormField
                    control={form.control}
                    name={stageConfig.threshold as any}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className='text-sm font-medium'>
                          Minimum Score Threshold *
                        </FormLabel>
                        <FormControl>
                          <Input
                            type='number'
                            min='0'
                            max='100'
                            step='1'
                            value={field.value || ''}
                            onChange={(e) => {
                              const rawValue = e.target.value;
                              // Allow empty string or convert to number
                              const value = rawValue === '' ? undefined : Number(rawValue);
                              
                              // Validate the value
                              if (value !== undefined) {
                                if (value < 0) {
                                  form.setError(stageConfig.threshold as any, {
                                    type: 'manual',
                                    message: 'Score must be at least 0.'
                                  });
                                  field.onChange(value);
                                  return;
                                }
                                if (value > 100) {
                                  form.setError(stageConfig.threshold as any, {
                                    type: 'manual',
                                    message: 'Score cannot exceed 100.'
                                  });
                                  field.onChange(value);
                                  return;
                                }
                                
                                // Clear validation error when a valid value is entered
                                form.clearErrors(stageConfig.threshold as any);
                              }
                              
                              field.onChange(value);
                            }}
                            onWheel={(e) => e.currentTarget.blur()}
                            className="h-11 w-32"
                            placeholder="e.g., 75"
                          />
                        </FormControl>
                        <FormDescription className='text-xs text-muted-foreground'>
                          Candidates with scores ≥ this threshold will automatically progress to the next stage
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Note */}
      <div className='bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 rounded-lg p-4'>
        <p className='text-sm text-amber-800 dark:text-amber-200'>
          <span className='font-medium'>Note:</span> Autoprogression is optional and can be configured 
          independently for each stage. You can always manually progress candidates regardless of these settings.
        </p>
      </div>
    </div>
  );
};