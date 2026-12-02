'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Form } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, FileText, Edit, Workflow, ClipboardList, Zap, Lock, Info, Loader2 } from 'lucide-react';
import { BasicInfoStep } from '../draft/steps/basic-info';
import { JobDescriptionStep } from '../draft/steps/job-description';
import { WorkflowStep } from '../draft/steps/workflow';
import { QuestionnaireStep } from '../draft/steps/questionnaire';
import { AutoProgressionStep } from '../draft/steps/auto-progression';
import { SubmitRequestAction } from './submit-request-action';
import { ReviewJobRequestAction } from './review-job-request-action';
import { PublishApprovedRequestButton } from './publish-approved-request-button';
import { updateJobRequestDetails, updateJobRequestAsCreator } from '@/lib/actions/job-request';
import { formatDate } from '@/lib/format';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { type FormData, formSchema } from '@/features/jobs/components/create-job/types';
import { useTranslation } from '@/components/providers/i18n-provider';
import { useJobRequestPermissions } from '@/hooks/use-job-request-permissions';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface JobRequestEditorProps {
  jobRequest: any;
  jobRequestId: number;
}

export function JobRequestEditor({ jobRequest, jobRequestId }: JobRequestEditorProps) {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);

  // Get role-based permissions
  const permissions = useJobRequestPermissions(jobRequest);

  // Define all possible steps
  const ALL_STEPS = useMemo(() => [
    { id: 1, title: t('jobs.draftEditor.steps.workflow'), icon: Workflow, description: t('jobs.draftEditor.steps.workflowDescription'), requiresReviewer: false },
    { id: 2, title: t('jobs.draftEditor.steps.basicInfo'), icon: FileText, description: t('jobs.draftEditor.steps.basicInfoDescription'), requiresReviewer: false },
    { id: 3, title: t('jobs.draftEditor.steps.jobDescription'), icon: Edit, description: t('jobs.draftEditor.steps.jobDescriptionDescription'), requiresReviewer: false },
    { id: 4, title: t('jobs.draftEditor.steps.questionnaire'), icon: ClipboardList, description: t('jobs.draftEditor.steps.questionnaireDescription'), requiresReviewer: false },
    { id: 5, title: t('jobs.draftEditor.steps.autoProgression'), icon: Zap, description: t('jobs.draftEditor.steps.autoProgressionDescription'), requiresReviewer: true },
  ], [t]);

  // Filter steps based on permissions
  const STEPS = useMemo(() => {
    return ALL_STEPS.filter(step => permissions.availableSteps.includes(step.id));
  }, [ALL_STEPS, permissions.availableSteps]);

  // Ensure current step is valid for available steps
  useEffect(() => {
    if (STEPS.length > 0 && !STEPS.find(s => s.id === currentStep)) {
      setCurrentStep(STEPS[0].id);
    }
  }, [STEPS, currentStep]);

  const defaultValues = useMemo(() => {
    if (!jobRequest) return {};
    const locationParts = jobRequest.location?.split(',').map((s: string) => s.trim()) || [];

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

    // Map jobSettings to form fields for auto-progression
    const jobSettingsMap: Record<string, any> = {};
    if (jobRequest.jobSettings && Array.isArray(jobRequest.jobSettings)) {
      jobRequest.jobSettings.forEach((setting: any) => {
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
      title: jobRequest.title || '',
      description: jobRequest.description || '',
      criticalInstructions: jobRequest.criticalInstructions || '',
      country,
      state,
      city,
      salaryMin: jobRequest.salaryMin || undefined,
      salaryMax: jobRequest.salaryMax || undefined,
      skills: jobRequest.skills || [],
      maxEducation: jobRequest.maxEducation || '',
      jobLanguage: jobRequest.jobLanguage || '',
      jobCurrency: jobRequest.jobCurrency || '',
      joiningDate: jobRequest.joiningDate ? new Date(jobRequest.joiningDate) : new Date(),
      expiryDate: jobRequest.expiryDate ? new Date(jobRequest.expiryDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      totalOpening: jobRequest.totalOpening || undefined,
      jobType: jobRequest.jobType || '',
      jobCategory: jobRequest.jobCategory || '',
      jobIndustry: jobRequest.jobIndustry || '',
      hiringFlow: typeof jobRequest.hiringFlow === 'string'
        ? jobRequest.hiringFlow
        : jobRequest.hiringFlow?.name || jobRequest.orgHiringFlow?.name || '',
      orgHiringFlowId: jobRequest.orgHiringFlowId || undefined,
      assessmentId: jobRequest.assessmentId || undefined,
      assessmentRequired: !!jobRequest.assessmentId,
      questionnaireEnabled: jobRequest.questionnaireEnabled || false,
      // Auto-progression settings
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
  }, [jobRequest]);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  // Update form values when jobRequest changes
  useEffect(() => {
    if (jobRequest) {
      form.reset(defaultValues, { keepDirtyValues: true });
    }
  }, [jobRequest, defaultValues, form]);

  useEffect(() => {
    const subscription = form.watch((_value: any, { name }: any) => {
      if (name && form.formState.errors[name as keyof typeof form.formState.errors]) {
        form.clearErrors(name as any);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const handleSave = useCallback(async (showToast = true) => {
    if (!permissions.canEdit) {
      // Don't show error, just silently skip save if no permission
      return true;
    }

    setIsSaving(true);
    try {
      const values = form.getValues();
      const dirtyFields = form.formState.dirtyFields;
      const formattedValues: Record<string, any> = {};

      // Only process fields that have changed
      if (!Object.keys(dirtyFields).length) {
        if (showToast) {
          toast.info(t('jobs.draftEditor.navigation.saved'));
        }
        setIsSaving(false);
        return true;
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

      // Auto-progression fields - only if user has permission (creator/maintainer)
      if (permissions.canEditAutoProgression) {
        const autoProgressionChanged =
          dirtyFields.sourcingAutoProgress || dirtyFields.screeningAutoProgress ||
          dirtyFields.InterviewAutoProgress || dirtyFields.assessmentAutoProgress ||
          dirtyFields.offerAutoProgress || dirtyFields.hiringAutoProgress ||
          dirtyFields.sourcingThreshold || dirtyFields.screeningThreshold ||
          dirtyFields.assessmentThreshold || dirtyFields.InterviewThreshold;

        if (autoProgressionChanged) {
          const jobSettings = [];

          if (dirtyFields.sourcingAutoProgress || dirtyFields.sourcingThreshold) {
            jobSettings.push({
              settingType: 'SOURCING',
              autoStartProgress: values.sourcingAutoProgress || false,
              autoPassScore: values.sourcingAutoProgress && values.sourcingThreshold !== undefined
                ? Number(values.sourcingThreshold)
                : 70
            });
          }

          if (dirtyFields.screeningAutoProgress || dirtyFields.screeningThreshold) {
            jobSettings.push({
              settingType: 'SCREENING',
              autoStartProgress: values.screeningAutoProgress || false,
              autoPassScore: values.screeningAutoProgress && values.screeningThreshold !== undefined
                ? Number(values.screeningThreshold)
                : 70
            });
          }

          if (dirtyFields.InterviewAutoProgress || dirtyFields.InterviewThreshold) {
            jobSettings.push({
              settingType: 'INTERVIEW',
              autoStartProgress: values.InterviewAutoProgress || false,
              autoPassScore: values.InterviewAutoProgress && values.InterviewThreshold !== undefined
                ? Number(values.InterviewThreshold)
                : 70
            });
          }

          if (dirtyFields.assessmentAutoProgress || dirtyFields.assessmentThreshold) {
            jobSettings.push({
              settingType: 'ASSESSMENT',
              autoStartProgress: values.assessmentAutoProgress || false,
              autoPassScore: values.assessmentAutoProgress && values.assessmentThreshold !== undefined
                ? Number(values.assessmentThreshold)
                : 70
            });
          }

          if (dirtyFields.offerAutoProgress) {
            jobSettings.push({
              settingType: 'OFFER',
              autoStartProgress: values.offerAutoProgress || false,
              autoPassScore: 0
            });
          }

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
      }

      // Use appropriate endpoint based on status and role
      // If status is PENDING or APPROVED, use creator endpoint (only creators can edit these)
      // Otherwise (DRAFT, REJECTED), use details endpoint (standard edit)
      const currentStatus = jobRequest.status || jobRequest.stage;
      const isPendingOrApproved =
        currentStatus === 'REQUEST_PENDING' ||
        currentStatus === 'PENDING' ||
        currentStatus === 'REQUEST_APPROVED' ||
        currentStatus === 'APPROVED' ||
        currentStatus === 'UNDER_REVIEW';

      const result = (permissions.isCreatorOrMaintainer && isPendingOrApproved)
        ? await updateJobRequestAsCreator(jobRequestId, formattedValues)
        : await updateJobRequestDetails(jobRequestId, formattedValues);

      if (result.success) {
        form.reset(values, { keepValues: true });
        if (showToast) {
          toast.success(t('jobs.draftEditor.navigation.saved'));
        }
        return true;
      } else {
        if (showToast) {
          toast.error(t('jobs.draftEditor.navigation.saveFailed'), { description: result.error });
        }
        return false;
      }
    } catch (error: any) {
      if (showToast) {
        toast.error(t('jobs.draftEditor.navigation.saveFailed'));
      }
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [form, jobRequestId, t, permissions, jobRequest.status, jobRequest.stage]);

  const renderStepContent = () => {
    switch (currentStep) {
      case 1: return <WorkflowStep form={form} job={jobRequest} />;
      case 2: return <BasicInfoStep form={form} job={jobRequest} />;
      case 3: return <JobDescriptionStep form={form} job={jobRequest} />;
      case 4: return <QuestionnaireStep form={form} job={jobRequest} onSave={() => handleSave(false)} />;
      case 5: return <AutoProgressionStep form={form} job={jobRequest} />;
      default: return null;
    }
  };

  // Show permission info for regular users (not creators/maintainers)
  const showPermissionInfo = !permissions.isCreatorOrMaintainer;

  return (
    <Form {...form}>
      <form className='flex-1 flex flex-col overflow-hidden bg-card p-6 rounded-lg border'>
        {/* Permission Info for Regular Users */}
        {showPermissionInfo && (
          <Alert className='mb-4 border-blue-500/30 bg-blue-500/5'>
            <Info className='h-4 w-4 text-blue-500' />
            <AlertDescription>
              <p className='text-sm'>
                <span className='font-semibold'>{t('jobs.jobRequests.editor.permissionNote')}</span> {t('jobs.jobRequests.editor.permissionDescription')}
              </p>
            </AlertDescription>
          </Alert>
        )}

        <div className='border-b pb-4 mb-6'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2 overflow-x-auto pb-2 w-full'>
              {STEPS.map((step, index) => {
                const StepIcon = step.icon;
                const isActive = currentStep === step.id;
                const isLocked = step.requiresReviewer && !permissions.isCreatorOrMaintainer;

                return (
                  <div key={step.id} className='flex items-center shrink-0'>
                    <button
                      type='button'
                      onClick={async () => {
                        if (permissions.canEdit) {
                          const saved = await handleSave(false);
                          if (!saved) return;
                        }
                        setCurrentStep(step.id);
                      }}
                      disabled={isLocked}
                      className={cn(
                        'flex items-center gap-3 px-4 py-3 rounded-lg transition-all',
                        isActive && 'bg-background shadow-sm border',
                        !isActive && !isLocked && 'opacity-60 hover:bg-background/50',
                        isLocked && 'opacity-40 cursor-not-allowed'
                      )}
                    >
                      <div className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
                        isActive && !isLocked && 'bg-primary text-primary-foreground',
                        !isActive && !isLocked && 'bg-muted',
                        isLocked && 'bg-muted'
                      )}>
                        {isLocked ? <Lock className='h-4 w-4' /> : <StepIcon className='h-4 w-4' />}
                      </div>
                      <div className='text-left'>
                        <div className={cn('font-medium text-sm flex items-center gap-2', !isActive && 'hidden md:block')}>
                          {step.title}
                          {isLocked && (
                            <span className='text-xs text-muted-foreground'>{t('jobs.jobRequests.editor.creatorOnlyLabel')}</span>
                          )}
                        </div>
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
          <div className='pr-4 relative'>
            {renderStepContent()}
          </div>
        </ScrollArea>

        {/* Navigation buttons - always show for navigation, save only if can edit */}
        <div className='border-t pt-4 mt-6 flex justify-between'>
          <Button
            type='button'
            variant='outline'
            onClick={() => {
              const currentIndex = STEPS.findIndex(s => s.id === currentStep);
              if (currentIndex > 0) {
                setCurrentStep(STEPS[currentIndex - 1].id);
              }
            }}
            disabled={STEPS.findIndex(s => s.id === currentStep) === 0}
          >
            <ChevronLeft className='h-4 w-4 mr-2' />
            {t('jobs.draftEditor.navigation.previous')}
          </Button>
          {STEPS.findIndex(s => s.id === currentStep) < STEPS.length - 1 ? (
            <Button
              type='button'
              onClick={async () => {
                // Always try to save if user can edit
                if (permissions.canEdit) {
                  const saved = await handleSave(false); // Don't show toast for auto-save
                  if (!saved) {
                    toast.error('Failed to save changes');
                    return; // Don't navigate if save failed
                  }
                }
                // Navigate to next step
                const currentIndex = STEPS.findIndex(s => s.id === currentStep);
                if (currentIndex < STEPS.length - 1) {
                  setCurrentStep(STEPS[currentIndex + 1].id);
                }
              }}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {t('jobs.draftEditor.navigation.saving')}
                </>
              ) : (
                <>
                  {permissions.canEdit ? t('jobs.draftEditor.navigation.saveAndNext') : t('jobs.draftEditor.navigation.next')}
                  <ChevronRight className='h-4 w-4 ml-2' />
                </>
              )}
            </Button>
          ) : (
            <div className='flex gap-2'>
              {/* Save Draft button - only show if user can edit */}
              {permissions.canEdit && (
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => handleSave(true)}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                      {t('jobs.draftEditor.navigation.saving')}
                    </>
                  ) : (
                    t('jobs.draftEditor.navigation.saveDraft')
                  )}
                </Button>
              )}
              {/* Submit button for regular users */}
              <SubmitRequestAction jobRequestId={jobRequestId} canSubmit={permissions.canSubmit} onSave={() => handleSave(false)} />
              {/* Approve/Reject button for creators/maintainers */}
              <ReviewJobRequestAction jobRequestId={jobRequestId} canApproveReject={permissions.canApproveReject} onSave={() => handleSave(false)} />
              {/* Publish button for approved requests */}
              <PublishApprovedRequestButton jobRequestId={jobRequestId} canPublish={permissions.canPublish} onSave={() => handleSave(false)} />
            </div>
          )}
        </div>
      </form>
    </Form>
  );
}
