'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Form } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, FileText, Edit, Workflow, Zap, ClipboardList } from 'lucide-react';
import { BasicInfoStep } from './steps/basic-info';
import { JobDescriptionStep } from './steps/job-description';
import { WorkflowStep } from './steps/workflow';
import { AutoProgressionStep } from './steps/auto-progression';
import { QuestionnaireStep } from './steps/questionnaire';
import { PublishAction } from './publish-action';
import { updateJobDetails } from '@/lib/actions/job';
import { formatDate } from '@/lib/format';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { type FormData, formSchema } from '@/features/jobs/components/create-job/types';
import { useTranslation } from '@/components/providers/i18n-provider';

interface JobDraftEditorProps {
  job: any;
  jobId: number;
}

export function JobDraftEditor({ job, jobId }: JobDraftEditorProps) {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);

  const STEPS = [
    { id: 1, title: t('jobs.draftEditor.steps.workflow'), icon: Workflow, description: t('jobs.draftEditor.steps.workflowDescription') },
    { id: 2, title: t('jobs.draftEditor.steps.basicInfo'), icon: FileText, description: t('jobs.draftEditor.steps.basicInfoDescription') },
    { id: 3, title: t('jobs.draftEditor.steps.jobDescription'), icon: Edit, description: t('jobs.draftEditor.steps.jobDescriptionDescription') },
    { id: 4, title: t('jobs.draftEditor.steps.questionnaire'), icon: ClipboardList, description: t('jobs.draftEditor.steps.questionnaireDescription') },
    { id: 5, title: t('jobs.draftEditor.steps.autoProgression'), icon: Zap, description: t('jobs.draftEditor.steps.autoProgressionDescription') },
  ];

  const defaultValues = useMemo(() => {
    if (!job) return {};
    const locationParts = job.location?.split(',').map((s: string) => s.trim()) || [];

    // Parse location based on format: "city, state, country" or "state, country"
    let city = '';
    let state = '';
    let country = '';
    
    if (locationParts.length === 3) {
      // Format: "city, state, country"
      city = locationParts[0];
      state = locationParts[1];
      country = locationParts[2];
    } else if (locationParts.length === 2) {
      // Format: "state, country"
      state = locationParts[0];
      country = locationParts[1];
    } else if (locationParts.length === 1) {
      // Only country provided
      country = locationParts[0];
    }

    // Map jobSettings to form fields
    const jobSettingsMap: Record<string, any> = {};
    if (job.jobSettings && Array.isArray(job.jobSettings)) {
      job.jobSettings.forEach((setting: any) => {
        const settingType = setting.settingType?.toUpperCase();
        if (settingType === 'SOURCING') {
          jobSettingsMap.sourcingAutoProgress = setting.autoStartProgress || false;
          jobSettingsMap.sourcingThreshold = setting.autoPassScore !== undefined && setting.autoPassScore !== null
            ? setting.autoPassScore
            : undefined;
        } else if (settingType === 'SCREENING') {
          jobSettingsMap.screeningAutoProgress = setting.autoStartProgress || false;
          jobSettingsMap.screeningThreshold = setting.autoPassScore !== undefined && setting.autoPassScore !== null
            ? setting.autoPassScore
            : undefined;
        } else if (settingType === 'INTERVIEW') {
          jobSettingsMap.InterviewAutoProgress = setting.autoStartProgress || false;
          jobSettingsMap.InterviewThreshold = setting.autoPassScore !== undefined && setting.autoPassScore !== null
            ? setting.autoPassScore
            : undefined;
        } else if (settingType === 'ASSESSMENT') {
          jobSettingsMap.assessmentAutoProgress = setting.autoStartProgress || false;
          jobSettingsMap.assessmentThreshold = setting.autoPassScore !== undefined && setting.autoPassScore !== null
            ? setting.autoPassScore
            : undefined;
        } else if (settingType === 'OFFER') {
          jobSettingsMap.offerAutoProgress = setting.autoStartProgress || false;
        } else if (settingType === 'HIRING') {
          jobSettingsMap.hiringAutoProgress = setting.autoStartProgress || false;
        }
      });
    }

    return {
      title: job.title || '',
      description: job.description || '',
      criticalInstructions: job.criticalInstructions || '',
      country,
      state,
      city,
      salaryMin: job.salaryMin || undefined,
      salaryMax: job.salaryMax || undefined,
      skills: job.skills || [],
      maxEducation: job.maxEducation || '',
      jobLanguage: job.jobLanguage || '',
      jobCurrency: job.jobCurrency || '',
      joiningDate: job.joiningDate ? new Date(job.joiningDate) : new Date(),
      expiryDate: job.expiryDate ? new Date(job.expiryDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      totalOpening: job.totalOpening || undefined,
      jobType: job.jobType || '',
      jobCategory: job.jobCategory || '',
      jobIndustry: job.jobIndustry || '',
      hiringFlow: job.hiringFlow || '',
      orgHiringFlowId: job.orgHiringFlowId || undefined,
      assessmentId: job.assessmentId || undefined,
      assessmentRequired: !!job.assessmentId,
      questionnaireEnabled: job.questionnaireEnabled || false,
      sourcingAutoProgress: jobSettingsMap.sourcingAutoProgress || false,
      screeningAutoProgress: jobSettingsMap.screeningAutoProgress || false,
      InterviewAutoProgress: jobSettingsMap.InterviewAutoProgress || false,
      assessmentAutoProgress: jobSettingsMap.assessmentAutoProgress || false,
      offerAutoProgress: jobSettingsMap.offerAutoProgress || false,
      hiringAutoProgress: jobSettingsMap.hiringAutoProgress || false,
      sourcingThreshold: jobSettingsMap.sourcingThreshold || undefined,
      screeningThreshold: jobSettingsMap.screeningThreshold || undefined,
      assessmentThreshold: jobSettingsMap.assessmentThreshold || undefined,
      InterviewThreshold: jobSettingsMap.InterviewThreshold || undefined,
    };
  }, [job]);
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  // Update form values when job changes
  useEffect(() => {
    if (job) {
      form.reset(defaultValues, { keepDirtyValues: true });
    }
  }, [job, defaultValues, form]);

  useEffect(() => {
    const subscription = form.watch((_value: any, { name }: any) => {
      if (name && form.formState.errors[name as keyof typeof form.formState.errors]) {
        form.clearErrors(name as any);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const values = form.getValues();
      const dirtyFields = form.formState.dirtyFields;
      const formattedValues: Record<string, any> = {};

      // Only process fields that have changed
      if (!Object.keys(dirtyFields).length) {
        toast.info(t('jobs.draftEditor.navigation.saved'));
        setIsSaving(false);
        return;
      }

      // Location handling - only if any location field changed
      if (dirtyFields.city || dirtyFields.state || dirtyFields.country) {
        formattedValues.location = values.city
          ? `${values.city}, ${values.state}, ${values.country}`
          : `${values.state}, ${values.country}`;
      }

      // Basic fields - only if changed
      if (dirtyFields.title) formattedValues.title = values.title;
      if (dirtyFields.description) formattedValues.description = values.description;
      if (dirtyFields.criticalInstructions) formattedValues.criticalInstructions = values.criticalInstructions;
      if (dirtyFields.skills) formattedValues.skills = values.skills;
      if (dirtyFields.maxEducation) formattedValues.maxEducation = values.maxEducation;
      if (dirtyFields.jobLanguage) formattedValues.jobLanguage = values.jobLanguage;
      if (dirtyFields.jobCurrency) formattedValues.jobCurrency = values.jobCurrency;
      if (dirtyFields.jobType) formattedValues.jobType = values.jobType;
      if (dirtyFields.jobCategory) formattedValues.jobCategory = values.jobCategory;
      if (dirtyFields.jobIndustry) formattedValues.jobIndustry = values.jobIndustry;

      // Numeric fields - only if changed
      if (dirtyFields.salaryMin && values.salaryMin !== undefined) {
        formattedValues.salaryMin = Number(values.salaryMin);
      }
      if (dirtyFields.salaryMax && values.salaryMax !== undefined) {
        formattedValues.salaryMax = Number(values.salaryMax);
      }
      if (dirtyFields.totalOpening) {
        const totalOpeningValue = typeof values.totalOpening === 'string' ? values.totalOpening : String(values.totalOpening || '');
        formattedValues.totalOpening = totalOpeningValue && totalOpeningValue !== '' ? Number(totalOpeningValue) : 1;
      }
      // Send orgHiringFlowId instead of hiringFlow name
      if ((dirtyFields.hiringFlow || dirtyFields.orgHiringFlowId) && values.orgHiringFlowId) {
        formattedValues.orgHiringFlowId = Number(values.orgHiringFlowId);
      }
      if (dirtyFields.assessmentId && values.assessmentId) {
        formattedValues.assessmentId = Number(values.assessmentId);
      }
      if (dirtyFields.questionnaireEnabled !== undefined) {
        formattedValues.questionnaireEnabled = Boolean(values.questionnaireEnabled);
      }

      // Date fields - only if changed
      if (dirtyFields.joiningDate && values.joiningDate) {
        formattedValues.joiningDate = formatDate(values.joiningDate);
      }
      if (dirtyFields.expiryDate && values.expiryDate) {
        formattedValues.expiryDate = formatDate(values.expiryDate);
      }

      // Auto-progression fields - map to jobSettings format
      const autoProgressionChanged =
        dirtyFields.sourcingAutoProgress || dirtyFields.screeningAutoProgress ||
        dirtyFields.InterviewAutoProgress || dirtyFields.assessmentAutoProgress ||
        dirtyFields.offerAutoProgress || dirtyFields.hiringAutoProgress ||
        dirtyFields.sourcingThreshold || dirtyFields.screeningThreshold ||
        dirtyFields.assessmentThreshold || dirtyFields.InterviewThreshold;

      if (autoProgressionChanged) {
        const jobSettings = [];

        // Sourcing
        if (dirtyFields.sourcingAutoProgress || dirtyFields.sourcingThreshold) {
          jobSettings.push({
            settingType: 'SOURCING',
            autoStartProgress: values.sourcingAutoProgress || false,
            autoPassScore: values.sourcingAutoProgress && values.sourcingThreshold !== undefined
              ? Number(values.sourcingThreshold)
              : 70
          });
        }

        // Screening
        if (dirtyFields.screeningAutoProgress || dirtyFields.screeningThreshold) {
          jobSettings.push({
            settingType: 'SCREENING',
            autoStartProgress: values.screeningAutoProgress || false,
            autoPassScore: values.screeningAutoProgress && values.screeningThreshold !== undefined
              ? Number(values.screeningThreshold)
              : 70
          });
        }

        // Interview
        if (dirtyFields.InterviewAutoProgress || dirtyFields.InterviewThreshold) {
          jobSettings.push({
            settingType: 'INTERVIEW',
            autoStartProgress: values.InterviewAutoProgress || false,
            autoPassScore: values.InterviewAutoProgress && values.InterviewThreshold !== undefined
              ? Number(values.InterviewThreshold)
              : 70
          });
        }

        // Assessment
        if (dirtyFields.assessmentAutoProgress || dirtyFields.assessmentThreshold) {
          jobSettings.push({
            settingType: 'ASSESSMENT',
            autoStartProgress: values.assessmentAutoProgress || false,
            autoPassScore: values.assessmentAutoProgress && values.assessmentThreshold !== undefined
              ? Number(values.assessmentThreshold)
              : 70
          });
        }

        // Offer
        if (dirtyFields.offerAutoProgress) {
          jobSettings.push({
            settingType: 'OFFER',
            autoStartProgress: values.offerAutoProgress || false,
            autoPassScore: 0
          });
        }

        // Hiring
        if (dirtyFields.hiringAutoProgress) {
          jobSettings.push({
            settingType: 'HIRING',
            autoStartProgress: values.hiringAutoProgress || false,
            autoPassScore: 0
          });
        }

        if (jobSettings.length > 0) {
          formattedValues.jobSettings = jobSettings;
        }
      }

      const result = await updateJobDetails(jobId, formattedValues);

      if (result.success) {
        form.reset(values, { keepValues: true });
        toast.success(t('jobs.draftEditor.navigation.saved'));
      } else {
        toast.error(t('jobs.draftEditor.navigation.saveFailed'), { description: result.error });
      }
    } catch (error: any) {
      toast.error(t('jobs.draftEditor.navigation.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  }, [form, jobId, t]);

  const renderStepContent = () => {
    switch (currentStep) {
      case 1: return <WorkflowStep form={form} job={job} />;
      case 2: return <BasicInfoStep form={form} job={job} />;
      case 3: return <JobDescriptionStep form={form} job={job} />;
      case 4: return <QuestionnaireStep form={form} job={job} onSave={handleSave} />;
      case 5: return <AutoProgressionStep form={form} job={job} />;
      default: return null;
    }
  };

  return (
    <Form {...form}>
      <form className='flex-1 flex flex-col overflow-hidden bg-card p-6 rounded-lg border'>
        <div className='border-b pb-4 mb-6'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2 overflow-x-auto pb-2 w-full'>
              {STEPS.map((step, index) => {
                const StepIcon = step.icon;
                const isActive = currentStep === step.id;
                return (
                  <div key={step.id} className='flex items-center shrink-0'>
                    <button
                      type='button'
                      onClick={() => setCurrentStep(step.id)}
                      className={cn(
                        'flex items-center gap-3 px-4 py-3 rounded-lg transition-all hover:bg-background/50',
                        isActive && 'bg-background shadow-sm border',
                        !isActive && 'opacity-60'
                      )}
                    >
                      <div className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
                        isActive && 'bg-primary text-primary-foreground',
                        !isActive && 'bg-muted'
                      )}>
                        <StepIcon className='h-4 w-4' />
                      </div>
                      <div className='text-left'>
                        <div className={cn('font-medium text-sm', !isActive && 'hidden md:block')}>{step.title}</div>
                        <div className='text-xs text-muted-foreground hidden xl:block'>{step.description}</div>
                      </div>
                    </button>
                    {index < STEPS.length - 1 && <ChevronRight className='h-5 w-5 mx-1 text-muted-foreground shrink-0' />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <ScrollArea className='flex-1'>
          <div className='px-2 relative'>
            {renderStepContent()}
          </div>
        </ScrollArea>
        <div className='border-t pt-4 mt-6 flex justify-between'>
          <Button type='button' variant='outline' onClick={() => setCurrentStep(Math.max(1, currentStep - 1))} disabled={currentStep === 1}>
            <ChevronLeft className='h-4 w-4 mr-2' />
            {t('jobs.draftEditor.navigation.previous')}
          </Button>
          {currentStep < STEPS.length ? (
            <Button
              type='button'
              onClick={async () => {
                await handleSave();
                setCurrentStep(Math.min(STEPS.length, currentStep + 1));
              }}
              disabled={isSaving}
            >
              {isSaving ? t('jobs.draftEditor.navigation.saving') : t('jobs.draftEditor.navigation.next')}
              <ChevronRight className='h-4 w-4 ml-2' />
            </Button>
          ) : (
            <div className='flex gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? t('jobs.draftEditor.navigation.saving') : t('jobs.draftEditor.navigation.saveDraft')}
              </Button>
              <PublishAction jobId={jobId} job={job} onSave={handleSave} />
            </div>
          )}
        </div>
      </form>
    </Form>
  );
}
