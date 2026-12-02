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
import { Zap, Settings, TrendingUp, Target, Clock, AlertTriangle, X } from 'lucide-react';
import { toast } from 'sonner';
import { getHiringFlowStages } from '@/lib/actions/hiring-flow';
import { useTranslation } from '@/components/providers/i18n-provider';
import { DraftFormProps } from '../types';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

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

export const AutoProgressionStep: React.FC<DraftFormProps> = ({ form }) => {
  const { t } = useTranslation();
  const [activeStages, setActiveStages] = useState<HiringStage[]>([]);
  const [isLoadingStages, setIsLoadingStages] = useState(false);
  const [showWarning, setShowWarning] = useState(true);

  const watchedHiringFlow = form.watch('orgHiringFlowId');

  useEffect(() => {
    const fetchStages = async () => {
      if (!watchedHiringFlow) {
        setActiveStages([]);
        setIsLoadingStages(false);
        return;
      }

      setIsLoadingStages(true);
      try {
        const response = await getHiringFlowStages(watchedHiringFlow);
        const stages = response || [];

        const stagesWithActiveLevel = stages.filter((stage: HiringStage) =>
          ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'].includes(stage.stageType)
        );

        stagesWithActiveLevel.sort((a: HiringStage, b: HiringStage) => a.stageOrder - b.stageOrder);

        setActiveStages(stagesWithActiveLevel);

      } catch (error) {
        setActiveStages([]);
        toast.error('Failed to load hiring flow stages');
      } finally {
        setIsLoadingStages(false);
      }
    };

    fetchStages();
  }, [watchedHiringFlow]);

  if (isLoadingStages) {
    return (
      <div className='space-y-6'>
        <div className='bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 rounded-lg p-4'>
          <div className='flex items-start space-x-3'>
            <Skeleton className='w-8 h-8 rounded-full flex-shrink-0' />
            <div className='flex-1 space-y-2'>
              <Skeleton className='h-4 w-48' />
              <Skeleton className='h-3 w-full' />
            </div>
          </div>
        </div>

        <div className='space-y-4'>
          {[1, 2, 3].map((i) => (
            <div key={i} className='bg-card border rounded-lg p-6 shadow-sm'>
              <div className='flex items-center justify-between mb-4'>
                <div className='flex items-center space-x-4'>
                  <Skeleton className='w-11 h-11 rounded-full' />
                  <div className='space-y-2'>
                    <Skeleton className='h-5 w-32' />
                    <Skeleton className='h-4 w-48' />
                    <Skeleton className='h-5 w-16 rounded-full' />
                  </div>
                </div>
                <div className='flex items-center space-x-3'>
                  <Skeleton className='h-4 w-36' />
                  <Skeleton className='h-6 w-11 rounded-full' />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!watchedHiringFlow || activeStages.length === 0) {
    return (
      <div className='text-center py-12'>
        <Zap className='mx-auto h-12 w-12 text-muted-foreground/40' />
        <h3 className='mt-4 text-lg font-medium'>{t('jobs.noStagesAvailable')}</h3>
        <p className='mt-2 text-sm text-muted-foreground max-w-md mx-auto'>
          {!watchedHiringFlow
            ? t('jobs.selectHiringFlowFirst')
            : t('jobs.noEligibleStages')}
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Warning Dialog */}
      <Dialog open={showWarning} onOpenChange={setShowWarning}>
        <DialogContent className='max-w-lg'>
          <DialogHeader>
            <DialogTitle className='flex items-center space-x-2 text-amber-900 dark:text-amber-100'>
              <div className='bg-amber-100 dark:bg-amber-900/30 rounded-full p-2'>
                <AlertTriangle className='h-5 w-5 text-amber-600 dark:text-amber-500' />
              </div>
              <span>{t('jobs.autoprogressionWarning')}</span>
            </DialogTitle>
            <DialogDescription className='text-amber-800 dark:text-amber-200 pt-4'>
              {t('jobs.autoprogressionWarningMessage')}
            </DialogDescription>
          </DialogHeader>
          <div className='flex justify-end pt-4'>
            <Button onClick={() => setShowWarning(false)} variant='default'>
              {t('common.understood')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* How it Works Info Card */}
      <div className='bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border border-blue-200 dark:border-blue-800/50 rounded-lg p-6'>
        <div className='flex items-start space-x-3'>
          <div className='bg-blue-100 dark:bg-blue-900/30 rounded-full p-2 flex-shrink-0'>
            <TrendingUp className='h-4 w-4 text-blue-600 dark:text-blue-400' />
          </div>
          <div className='flex-1'>
            <h4 className='font-medium text-blue-900 dark:text-blue-100 text-sm'>
              {t('jobs.howAutoprogressionWorks')}
            </h4>
            <p className='text-sm text-blue-800 dark:text-blue-200 mt-1'>
              {t('jobs.autoprogressionDescription')}
            </p>
            <p className='text-xs text-blue-700 dark:text-blue-300 mt-2 italic'>
              <span className='font-medium'>{t('jobs.autoprogressionNote')}</span> {t('jobs.autoprogressionNoteMessage')}
            </p>
          </div>
        </div>
      </div>

      <div className='space-y-4'>
        {activeStages.map((stage) => {
          const stageConfig = STAGE_FIELD_MAP[stage.stageType as keyof typeof STAGE_FIELD_MAP];
          const stageInfo = STAGE_INFO[stage.stageType as keyof typeof STAGE_INFO];

          if (!stageConfig || !stageInfo) return null;

          const IconComponent = stageInfo.icon;
          const isAutoProgressEnabled = form.watch(stageConfig.autoProgress as any);

          return (
            <div key={stage.id} className='bg-card border rounded-lg p-6 shadow-sm'>
              <div className='flex items-center justify-between mb-4'>
                <div className='flex items-center space-x-4'>
                  <div className='bg-primary/10 dark:bg-primary/20 rounded-full p-3'>
                    <IconComponent className='h-5 w-5 text-primary' />
                  </div>
                  <div>
                    <h4 className='font-semibold text-base'>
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

                <FormField
                  control={form.control}
                  name={stageConfig.autoProgress as any}
                  render={({ field }) => (
                    <FormItem className='flex items-center space-x-3'>
                      <FormLabel className='text-sm font-medium cursor-pointer'>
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

              {isAutoProgressEnabled && (
                <div className='bg-muted/30 border rounded-lg p-4 ml-16'>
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
                              const value = rawValue === '' ? undefined : Number(rawValue);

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

                                form.clearErrors(stageConfig.threshold as any);
                              }

                              field.onChange(value);
                            }}
                            onWheel={(e) => e.currentTarget.blur()}
                            className='h-11 w-32'
                            placeholder='e.g., 75'
                          />
                        </FormControl>
                        <FormDescription className='text-xs text-muted-foreground'>
                          Candidates with scores ≥ this threshold will automatically progress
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
    </div>
  );
};
