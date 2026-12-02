'use client';

import type React from 'react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { ScrollArea } from '@/components/ui/scroll-area';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, CalendarIcon, Edit, Target, Settings, TrendingUp, Clock, Briefcase, Users, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { updateJob, getJob } from '@/lib/actions/job';
import { formatDate } from '@/lib/format';
import { useTranslation } from '@/components/providers/i18n-provider';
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

const editJobDatesSchema = z.object({
  expiryDate: z.date({
    required_error: 'Expiry date is required',
  }),
  totalOpening: z.string({
    required_error: 'Total openings is required',
  }).min(1, 'Total openings is required').refine(
    (val) => {
      const num = Number(val);
      return !isNaN(num) && num >= 1 && num <= 100000;
    },
    {
      message: 'Total openings must be a number between 1 and 100,000',
    }
  ),
  // Auto-progression fields
  sourcingAutoProgress: z.boolean().optional(),
  screeningAutoProgress: z.boolean().optional(),
  InterviewAutoProgress: z.boolean().optional(),
  assessmentAutoProgress: z.boolean().optional(),
  offerAutoProgress: z.boolean().optional(),
  hiringAutoProgress: z.boolean().optional(),
  sourcingThreshold: z.string().optional().refine(
    (val) => {
      if (!val || val === '') return true;
      const num = Number(val);
      return !isNaN(num) && num >= 0 && num <= 100;
    },
    {
      message: 'Threshold must be between 0 and 100',
    }
  ),
  screeningThreshold: z.string().optional().refine(
    (val) => {
      if (!val || val === '') return true;
      const num = Number(val);
      return !isNaN(num) && num >= 0 && num <= 100;
    },
    {
      message: 'Threshold must be between 0 and 100',
    }
  ),
  InterviewThreshold: z.string().optional().refine(
    (val) => {
      if (!val || val === '') return true;
      const num = Number(val);
      return !isNaN(num) && num >= 0 && num <= 100;
    },
    {
      message: 'Threshold must be between 0 and 100',
    }
  ),
  assessmentThreshold: z.string().optional().refine(
    (val) => {
      if (!val || val === '') return true;
      const num = Number(val);
      return !isNaN(num) && num >= 0 && num <= 100;
    },
    {
      message: 'Threshold must be between 0 and 100',
    }
  ),
}).refine(
  (data) => data.expiryDate && data.expiryDate > new Date(),
  {
    message: 'Expiry date must be in the future',
    path: ['expiryDate'],
  }
);

type EditJobDatesFormData = z.infer<typeof editJobDatesSchema>;

interface EditJobDatesDialogProps {
  jobId: number;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const EditJobDatesDialog: React.FC<EditJobDatesDialogProps> = ({ 
  jobId, 
  children,
  open: externalOpen,
  onOpenChange: externalOnOpenChange
}) => {
  const { t } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingJob, setIsFetchingJob] = useState(false);
  const [job, setJob] = useState<any>(null);
  const [activeStages, setActiveStages] = useState<HiringStage[]>([]);
  const [isLoadingStages, setIsLoadingStages] = useState(false);
  const [initialFormValues, setInitialFormValues] = useState<EditJobDatesFormData | null>(null);

  // Use external state if provided, otherwise use internal state
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = externalOnOpenChange || setInternalOpen;

  const form = useForm<EditJobDatesFormData>({
    resolver: zodResolver(editJobDatesSchema),
    defaultValues: {
      expiryDate: undefined,
      totalOpening: '',
      sourcingAutoProgress: false,
      screeningAutoProgress: false,
      InterviewAutoProgress: false,
      assessmentAutoProgress: false,
      offerAutoProgress: false,
      hiringAutoProgress: false,
      sourcingThreshold: '',
      screeningThreshold: '',
      InterviewThreshold: '',
      assessmentThreshold: '',
    }
  });

  // Fetch job data and hiring flow stages when dialog opens
  useEffect(() => {
    const fetchData = async () => {
      if (!open || !jobId) return;
      
      setIsFetchingJob(true);
      setIsLoadingStages(true);
      try {
        const response = await getJob(jobId);
        if (response.success && response.data) {
          setJob(response.data);
          
          // Extract hiring flow stages from the job data
          if (response.data.OrgHiringFlow?.hiringFlowStages) {
            const stages = response.data.OrgHiringFlow.hiringFlowStages;
            
            const stagesWithActiveLevel = stages.filter((stage: HiringStage) =>
              ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'].includes(stage.stageType)
            );
            
            stagesWithActiveLevel.sort((a: HiringStage, b: HiringStage) => a.stageOrder - b.stageOrder);
            
            setActiveStages(stagesWithActiveLevel);
          } else {
            setActiveStages([]);
          }
        } else {
          toast.error(response.error || 'Failed to load job data');
          setOpen(false);
        }
      } catch (error) {
        toast.error('Failed to load job data');
        setOpen(false);
      } finally {
        setIsFetchingJob(false);
        setIsLoadingStages(false);
      }
    };

    fetchData();
  }, [open, jobId, setOpen]);

  // Set form values when job data is loaded
  useEffect(() => {
    if (!job || !open) return;

    // Map jobSettings to form fields
    const jobSettingsMap: Record<string, any> = {};
    if (job.jobSettings && Array.isArray(job.jobSettings)) {
      job.jobSettings.forEach((setting: any) => {
        const settingType = setting.settingType?.toUpperCase();
        if (settingType === 'SOURCING') {
          jobSettingsMap.sourcingAutoProgress = setting.autoStartProgress || false;
          jobSettingsMap.sourcingThreshold = setting.autoPassScore !== undefined && setting.autoPassScore !== null 
            ? String(setting.autoPassScore) 
            : '';
        } else if (settingType === 'SCREENING') {
          jobSettingsMap.screeningAutoProgress = setting.autoStartProgress || false;
          jobSettingsMap.screeningThreshold = setting.autoPassScore !== undefined && setting.autoPassScore !== null 
            ? String(setting.autoPassScore) 
            : '';
        } else if (settingType === 'INTERVIEW') {
          jobSettingsMap.InterviewAutoProgress = setting.autoStartProgress || false;
          jobSettingsMap.InterviewThreshold = setting.autoPassScore !== undefined && setting.autoPassScore !== null 
            ? String(setting.autoPassScore) 
            : '';
        } else if (settingType === 'ASSESSMENT') {
          jobSettingsMap.assessmentAutoProgress = setting.autoStartProgress || false;
          jobSettingsMap.assessmentThreshold = setting.autoPassScore !== undefined && setting.autoPassScore !== null 
            ? String(setting.autoPassScore) 
            : '';
        } else if (settingType === 'OFFER') {
          jobSettingsMap.offerAutoProgress = setting.autoStartProgress || false;
        } else if (settingType === 'HIRING') {
          jobSettingsMap.hiringAutoProgress = setting.autoStartProgress || false;
        }
      });
    }

    const formValues = {
      expiryDate: job.expiryDate ? new Date(job.expiryDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      totalOpening: String(job.totalOpening || 1),
      sourcingAutoProgress: jobSettingsMap.sourcingAutoProgress || false,
      screeningAutoProgress: jobSettingsMap.screeningAutoProgress || false,
      InterviewAutoProgress: jobSettingsMap.InterviewAutoProgress || false,
      assessmentAutoProgress: jobSettingsMap.assessmentAutoProgress || false,
      offerAutoProgress: jobSettingsMap.offerAutoProgress || false,
      hiringAutoProgress: jobSettingsMap.hiringAutoProgress || false,
      sourcingThreshold: jobSettingsMap.sourcingThreshold || '',
      screeningThreshold: jobSettingsMap.screeningThreshold || '',
      InterviewThreshold: jobSettingsMap.InterviewThreshold || '',
      assessmentThreshold: jobSettingsMap.assessmentThreshold || '',
    };

    form.reset(formValues);
    setInitialFormValues(formValues);
  }, [job, open, form]);

  const { isSubmitting } = form.formState;

  const onSubmit = async (values: EditJobDatesFormData) => {
    try {
      setIsLoading(true);
      
      if (!initialFormValues) {
        toast.error('Form not initialized properly');
        return;
      }
      
      // Prepare update data - only include changed fields
      const updateData: any = {};

      // Check if expiryDate changed
      const initialExpiryTime = initialFormValues.expiryDate?.getTime();
      const currentExpiryTime = values.expiryDate?.getTime();
      if (currentExpiryTime && initialExpiryTime !== currentExpiryTime) {
        updateData.expiryDate = formatDate(values.expiryDate);
      }

      // Check if totalOpening changed
      if (values.totalOpening !== initialFormValues.totalOpening) {
        updateData.totalOpening = Number(values.totalOpening);
      }

      // Build jobSettings array - only send changed settings
      const jobSettings = [];
      
      // Sourcing - check if either autoProgress or threshold changed
      if (
        values.sourcingAutoProgress !== initialFormValues.sourcingAutoProgress ||
        values.sourcingThreshold !== initialFormValues.sourcingThreshold
      ) {
        const thresholdValue = values.sourcingThreshold && values.sourcingThreshold !== '' 
          ? Number(values.sourcingThreshold) 
          : 70;
        
        jobSettings.push({
          settingType: 'SOURCING',
          autoStartProgress: values.sourcingAutoProgress,
          autoPassScore: thresholdValue
        });
      }
      
      // Screening - check if either autoProgress or threshold changed
      if (
        values.screeningAutoProgress !== initialFormValues.screeningAutoProgress ||
        values.screeningThreshold !== initialFormValues.screeningThreshold
      ) {
        const thresholdValue = values.screeningThreshold && values.screeningThreshold !== '' 
          ? Number(values.screeningThreshold) 
          : 70;
        
        jobSettings.push({
          settingType: 'SCREENING',
          autoStartProgress: values.screeningAutoProgress,
          autoPassScore: thresholdValue
        });
      }
      
      // Interview - check if either autoProgress or threshold changed
      if (
        values.InterviewAutoProgress !== initialFormValues.InterviewAutoProgress ||
        values.InterviewThreshold !== initialFormValues.InterviewThreshold
      ) {
        const thresholdValue = values.InterviewThreshold && values.InterviewThreshold !== '' 
          ? Number(values.InterviewThreshold) 
          : 70;
        
        jobSettings.push({
          settingType: 'INTERVIEW',
          autoStartProgress: values.InterviewAutoProgress,
          autoPassScore: thresholdValue
        });
      }
      
      // Assessment - check if either autoProgress or threshold changed
      if (
        values.assessmentAutoProgress !== initialFormValues.assessmentAutoProgress ||
        values.assessmentThreshold !== initialFormValues.assessmentThreshold
      ) {
        const thresholdValue = values.assessmentThreshold && values.assessmentThreshold !== '' 
          ? Number(values.assessmentThreshold) 
          : 70;
        
        jobSettings.push({
          settingType: 'ASSESSMENT',
          autoStartProgress: values.assessmentAutoProgress,
          autoPassScore: thresholdValue
        });
      }
      
      // Offer - check if autoProgress changed
      if (values.offerAutoProgress !== initialFormValues.offerAutoProgress) {
        jobSettings.push({
          settingType: 'OFFER',
          autoStartProgress: values.offerAutoProgress,
          autoPassScore: 0
        });
      }
      
      // Hiring - check if autoProgress changed
      if (values.hiringAutoProgress !== initialFormValues.hiringAutoProgress) {
        jobSettings.push({
          settingType: 'HIRING',
          autoStartProgress: values.hiringAutoProgress,
          autoPassScore: 0
        });
      }
      
      // Only add jobSettings if we have any changed settings
      if (jobSettings.length > 0) {
        updateData.jobSettings = jobSettings;
      }

      // If nothing changed, show a message and close
      if (Object.keys(updateData).length === 0) {
        toast.info(t('jobs.editDates.noChangesDetected'));
        setOpen(false);
        return;
      }

      const result = await updateJob(jobId, updateData);
      
      if (result.success) {
        toast.success(t('jobs.jobUpdated'));
        setOpen(false);
      } else {
        toast.error(result.error || t('jobs.failedToLoad'));
      }
    } catch (error: any) {
      toast.error(t('jobs.failedToLoad'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      // Reset form to clear any validation errors and user input
      form.reset({
        expiryDate: undefined,
        totalOpening: '',
        sourcingAutoProgress: false,
        screeningAutoProgress: false,
        InterviewAutoProgress: false,
        assessmentAutoProgress: false,
        offerAutoProgress: false,
        hiringAutoProgress: false,
        sourcingThreshold: '',
        screeningThreshold: '',
        InterviewThreshold: '',
        assessmentThreshold: '',
      });
      form.clearErrors();
      setJob(null);
      setActiveStages([]);
      setInitialFormValues(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {children && (
        <DialogTrigger asChild>
          {children}
        </DialogTrigger>
      )}
      {!children && externalOpen === undefined && (
        <DialogTrigger asChild>
          <Button variant="ghost" size="sm">
            <Edit className="h-4 w-4 mr-2" />
            {t('jobs.editJob')}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4 border-b bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Settings className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">{t('jobs.editDates.title')}</DialogTitle>
              <DialogDescription className="text-sm">
                {t('jobs.editDates.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {isFetchingJob ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <div className="relative">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{t('jobs.editDates.loadingJobDetails')}</p>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 min-h-0 overflow-auto">
              <Form {...form}>
                <form id="edit-job-settings-form" onSubmit={form.handleSubmit(onSubmit)} className="px-6 py-5 space-y-6">
                  {/* Basic Settings Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-sm font-semibold">Basic Settings</h3>
                    </div>
                  
                  <div className="grid gap-4 sm:grid-cols-2">
                    {/* Expiry Date */}
                    <FormField
                      control={form.control}
                      name="expiryDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel className="text-sm font-medium">{t('jobs.editDates.expiryDateLabel')}</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  disabled={isSubmitting || isLoading}
                                  className={cn(
                                    'w-full pl-3 text-left font-normal h-10',
                                    !field.value && 'text-muted-foreground'
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, 'PPP')
                                  ) : (
                                    <span>{t('jobs.editDates.pickExpiryDate')}</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                              disabled={(date) =>
                                date < new Date(new Date().setHours(0, 0, 0, 0))
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                    {/* Total Openings */}
                    <FormField
                      control={form.control}
                      name="totalOpening"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium">
                            <div className="flex items-center gap-1.5">
                              <Users className="h-3.5 w-3.5 text-muted-foreground" />
                              {t('jobs.editDates.totalOpeningsLabel')}
                            </div>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type='text'
                              disabled={isSubmitting || isLoading}
                              value={field.value || ''}
                              onChange={(e) => {
                                const rawValue = e.target.value;
                                
                                // Only allow numeric input (including empty string)
                                if (rawValue === '' || /^\d+$/.test(rawValue)) {
                                  field.onChange(rawValue);
                                  
                                  // Clear any manual validation errors when user types valid input
                                  if (rawValue !== '' && Number(rawValue) >= 1 && Number(rawValue) <= 100000) {
                                    form.clearErrors('totalOpening');
                                  }
                                }
                              }}
                              className="h-10"
                              placeholder={t('jobs.editDates.totalOpeningsPlaceholder')}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Autoprogression Settings */}
                {activeStages.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-start gap-2">
                      <TrendingUp className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <h3 className="text-sm font-semibold">{t('jobs.editDates.autoProgressionSettings')}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {t('jobs.editDates.autoProgressionDescription')}
                        </p>
                      </div>
                    </div>

                    {isLoadingStages ? (
                      <div className="space-y-3 rounded-lg border p-3">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <Skeleton className="h-8 w-8 rounded-lg" />
                              <div className="space-y-1.5">
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-3 w-32" />
                              </div>
                            </div>
                            <Skeleton className="h-5 w-9 rounded-full" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-lg border divide-y">
                        {activeStages.map((stage) => {
                          const stageConfig = STAGE_FIELD_MAP[stage.stageType as keyof typeof STAGE_FIELD_MAP];
                          const stageInfo = STAGE_INFO[stage.stageType as keyof typeof STAGE_INFO];
                          
                          if (!stageConfig || !stageInfo) return null;

                          const IconComponent = stageInfo.icon;
                          const isAutoProgressEnabled = form.watch(stageConfig.autoProgress as any);

                          return (
                            <div key={stage.id} className="p-3">
                              <div className='flex items-center justify-between'>
                                <div className='flex items-center gap-3 flex-1 min-w-0'>
                                  <div className={cn(
                                    'flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                                    isAutoProgressEnabled ? 'bg-primary/10' : 'bg-muted'
                                  )}>
                                    <IconComponent className={cn(
                                      'h-4 w-4 transition-colors',
                                      isAutoProgressEnabled ? 'text-primary' : 'text-muted-foreground'
                                    )} />
                                  </div>
                                  <div className='min-w-0 flex-1'>
                                    <h5 className='font-medium text-sm'>{stageInfo.name}</h5>
                                    <p className='text-xs text-muted-foreground truncate'>{stageInfo.description}</p>
                                  </div>
                                </div>
                                
                                <div className='flex items-center gap-3 flex-shrink-0'>
                                  <FormField
                                    control={form.control}
                                    name={stageConfig.autoProgress as any}
                                    render={({ field }) => (
                                      <FormItem className='m-0'>
                                        <FormControl>
                                          <Switch
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                            disabled={isSubmitting || isLoading}
                                          />
                                        </FormControl>
                                      </FormItem>
                                    )}
                                  />
                                </div>
                              </div>
                              
                              {isAutoProgressEnabled && (
                                <div className='mt-3 ml-12 p-3 rounded-md bg-muted/50 border border-dashed'>
                                  <FormField
                                    control={form.control}
                                    name={stageConfig.threshold as any}
                                    render={({ field }) => (
                                      <FormItem className='m-0'>
                                        <div className='flex items-center justify-between gap-4'>
                                          <div className='flex items-center gap-2'>
                                            <Info className='h-3.5 w-3.5 text-muted-foreground' />
                                            <span className='text-xs text-muted-foreground'>
                                              Candidates with score ≥ threshold auto-progress
                                            </span>
                                          </div>
                                          <FormControl>
                                            <div className='flex items-center gap-2'>
                                              <span className='text-xs font-medium whitespace-nowrap'>{t('jobs.editDates.threshold')}</span>
                                              <Input
                                                type='text'
                                                disabled={isSubmitting || isLoading}
                                                value={field.value || ''}
                                                onChange={(e) => {
                                                  const rawValue = e.target.value;
                                                  
                                                  // Only allow numeric input (including empty string)
                                                  if (rawValue === '' || /^\d+$/.test(rawValue)) {
                                                    field.onChange(rawValue);
                                                    
                                                    // Validate the input
                                                    if (rawValue !== '') {
                                                      const numValue = Number(rawValue);
                                                      if (numValue < 0) {
                                                        form.setError(stageConfig.threshold as any, {
                                                          type: 'manual',
                                                          message: t('jobs.editDates.validation.thresholdMin')
                                                        });
                                                      } else if (numValue > 100) {
                                                        form.setError(stageConfig.threshold as any, {
                                                          type: 'manual',
                                                          message: t('jobs.editDates.validation.thresholdMax')
                                                        });
                                                      } else {
                                                        form.clearErrors(stageConfig.threshold as any);
                                                      }
                                                    } else {
                                                      form.clearErrors(stageConfig.threshold as any);
                                                    }
                                                  }
                                                }}
                                                className='h-8 w-16 text-sm text-center font-medium'
                                                placeholder='70'
                                              />
                                            </div>
                                          </FormControl>
                                        </div>
                                        {form.formState.errors[stageConfig.threshold as keyof typeof form.formState.errors] && (
                                          <p className='text-xs text-destructive mt-2'>
                                            {form.formState.errors[stageConfig.threshold as keyof typeof form.formState.errors]?.message as string}
                                          </p>
                                        )}
                                      </FormItem>
                                    )}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

              </form>
            </Form>
          </ScrollArea>
          
          <div className="flex-shrink-0 px-6 py-4 border-t bg-muted/30">
            <div className="flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isSubmitting || isLoading}
                className="min-w-[100px]"
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                form="edit-job-settings-form"
                disabled={isSubmitting || isLoading}
                className="min-w-[120px]"
              >
                {isSubmitting || isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('common.updating')}...
                  </>
                ) : (
                  t('common.update')
                )}
              </Button>
            </div>
          </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};