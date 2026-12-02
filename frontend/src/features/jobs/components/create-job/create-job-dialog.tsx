'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useForm } from 'react-hook-form';
import { 
  Loader2, 
  Plus, 
  Briefcase, 
  FileText, 
  ArrowLeft,
  ArrowRight,
  Lightbulb,
  Send
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createJobDraft } from '@/lib/actions/job';
import { createJobRequest } from '@/lib/actions/job-request';
import { fetchHiringFlow, fetchJobTitles } from '@/lib/actions/metadata';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from '@/components/providers/i18n-provider';
import { z } from 'zod';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import { JobTitleCombobox } from '@/components/ui/combobox/job-title-combobox';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type JobCreationType = 'job' | 'request' | null;

interface HiringFlow {
  id: number;
  name: string;
  isActive: boolean;
}

type JobFormData = {
  title: string;
  hiringFlowName: string;
  orgHiringFlowId: number | undefined;
};

interface JobTypeOption {
  type: JobCreationType;
  icon: React.ReactNode;
  title: string;
  description: string;
}

export function CreateJobDialog() {
  const router = useLocaleRouter();
  const [open, setOpen] = useState(false);
  const [jobType, setJobType] = useState<JobCreationType>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hiringFlows, setHiringFlows] = useState<HiringFlow[]>([]);
  const [loadingFlows, setLoadingFlows] = useState(false);
  const [hasFetchedFlows, setHasFetchedFlows] = useState(false);
  const { t } = useTranslation();

  const jobFormSchema = useMemo(() => z.object({
    title: z.string().min(3, t('jobs.jobRequests.createJobRequest.titleMinLength')),
    hiringFlowName: z.string().min(1, t('jobs.jobRequests.createJobRequest.selectHiringFlow')),
    orgHiringFlowId: z.number({
      required_error: t('jobs.jobRequests.createJobRequest.selectHiringFlow')
    })
  }), [t]);

  const form = useForm<JobFormData>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: {
      title: '',
      hiringFlowName: '',
      orgHiringFlowId: undefined
    }
  });

  const loadHiringFlows = useCallback(async () => {
    setLoadingFlows(true);
    try {
      const response = await fetchHiringFlow();
      const flows = response.data || [];
      const activeFlows = flows.filter((flow: HiringFlow) => flow.isActive);
      setHiringFlows(activeFlows);

      if (activeFlows.length === 1) {
        form.setValue('hiringFlowName', activeFlows[0].name);
        form.setValue('orgHiringFlowId', activeFlows[0].id);
      }
    } catch (error) {
      toast.error(t('jobs.jobRequests.createJobRequest.failedToLoadFlows'));
    } finally {
      setLoadingFlows(false);
      setHasFetchedFlows(true);
    }
  }, [form, t]);

  // Fetch function for MetadataCombobox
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

  // Load hiring flows when dialog opens
  useEffect(() => {
    if (open && !hasFetchedFlows && !loadingFlows) {
      loadHiringFlows();
    }
  }, [open, hasFetchedFlows, loadingFlows, loadHiringFlows]);

  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      // Reset everything when closing
      setJobType(null);
      form.reset();
      setHasFetchedFlows(false);
      setHiringFlows([]);
    }
  }, [form]);

  const handleBack = useCallback(() => {
    setJobType(null);
    form.reset();
  }, [form]);

  const onSubmit = useCallback(async (values: JobFormData) => {
    if (!jobType) return;
    
    setIsSubmitting(true);
    try {
      const requestData = {
        title: values.title,
        orgHiringFlowId: values.orgHiringFlowId!
      };

      if (jobType === 'job') {
        const result = await createJobDraft(requestData);
        if (result.success) {
          toast.success(t('jobs.draftCreatedSuccess'));
          // Redirect immediately without closing dialog first for better UX
          router.push(`/dashboard/jobs/${result.data.id}/draft`);
        } else {
          toast.error(result.message || t('jobs.createFailed'));
          setIsSubmitting(false);
        }
      } else {
        const result = await createJobRequest(requestData);
        if (result.success) {
          toast.success(t('jobs.jobRequests.createJobRequest.createdSuccess'));
          // Redirect immediately without closing dialog first for better UX
          router.push(`/dashboard/jobs/${result.data.id}/request`);
        } else {
          toast.error(result.message || t('jobs.jobRequests.createJobRequest.createFailed'));
          setIsSubmitting(false);
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('jobs.createFailed'));
      setIsSubmitting(false);
    }
  }, [jobType, router, t]);

  const hasNoHiringFlows = hasFetchedFlows && !loadingFlows && hiringFlows.length === 0 && open;

  const jobTypeOptions: JobTypeOption[] = [
    {
      type: 'job',
      icon: <Briefcase className="h-5 w-5" />,
      title: t('jobs.createJobDialog.createJob'),
      description: t('jobs.createJobDialog.createJobDescription')
    },
    {
      type: 'request',
      icon: <FileText className="h-5 w-5" />,
      title: t('jobs.createJobDialog.createRequest'),
      description: t('jobs.createJobDialog.createRequestDescription')
    }
  ];

  const renderTypeSelection = () => (
    <div className="py-2">
      <div className="grid grid-cols-2 gap-3">
        {jobTypeOptions.map((option) => (
          <button
            key={option.type}
            type="button"
            onClick={() => setJobType(option.type)}
            className={cn(
              "group relative flex flex-col items-center gap-3 rounded-xl border-2 p-6 text-center transition-all duration-200",
              "hover:border-primary hover:bg-primary/5 hover:shadow-sm",
              "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
              "active:scale-[0.98]"
            )}
          >
            <div className={cn(
              "flex h-12 w-12 items-center justify-center rounded-full transition-all duration-200",
              "bg-muted text-muted-foreground",
              "group-hover:bg-primary group-hover:text-primary-foreground group-hover:scale-110"
            )}>
              {option.icon}
            </div>
            
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">
                {option.title}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {option.description}
              </p>
            </div>

            <ArrowRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-primary transition-colors" />
          </button>
        ))}
      </div>
    </div>
  );

  const renderForm = () => (
    <>
      {hasNoHiringFlows ? (
        <Alert className="border-amber-500/30 bg-amber-500/5 dark:border-amber-500/40 dark:bg-amber-500/10">
          <AlertDescription>
            <div className="space-y-3 text-center py-2">
              <p className="text-sm font-medium text-foreground">
                {t('jobs.hiringFlowRequired')}
              </p>
              <p className="text-xs text-muted-foreground">
                {t('jobs.hiringFlowRequiredDescription')}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setOpen(false);
                  router.push('/dashboard/hiring-flow');
                }}
                className="mt-2"
              >
                {t('jobs.createHiringFlowFirst')}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            {/* Job Title */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">
                    {t('jobs.jobTitle')} <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <JobTitleCombobox
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (value) {
                          form.clearErrors('title');
                        }
                      }}
                      placeholder={t('jobs.jobTitlePlaceholder')}
                      searchPlaceholder={t('jobs.searchJobTitles')}
                      fetchOptions={fetchJobTitles}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Hiring Flow */}
            <FormField
              control={form.control}
              name="hiringFlowName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">
                    {t('jobs.selectHiringFlow')} <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <MetadataCombobox
                      value={field.value ?? ''}
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (value) {
                          form.clearErrors('hiringFlowName');
                          const selectedFlow = hiringFlows.find(f => f.name === value);
                          if (selectedFlow) {
                            form.setValue('orgHiringFlowId', selectedFlow.id);
                            form.clearErrors('orgHiringFlowId');
                          }
                        }
                      }}
                      placeholder={
                        loadingFlows
                          ? t('jobs.loadingHiringFlows')
                          : t('jobs.selectHiringFlow')
                      }
                      searchPlaceholder={t('jobs.searchHiringFlows')}
                      fetchOptions={fetchHiringFlowOptions}
                      error={!!form.formState.errors.hiringFlowName}
                      disabled={isSubmitting || loadingFlows}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Tip */}
            <div className="flex items-start gap-3 rounded-lg bg-muted/50 p-3">
              <Lightbulb className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                {jobType === 'job' 
                  ? t('jobs.quickCreateTip')
                  : t('jobs.jobRequests.createJobRequest.noteDescription')}
              </p>
            </div>
          </form>
        </Form>
      )}
    </>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="lg" className="font-medium">
          <Plus className="mr-2 h-4 w-4" />
          {t('jobs.create')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px] gap-0">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-lg font-semibold flex items-center gap-2">
            {jobType === null ? (
              <>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <Plus className="h-4 w-4 text-primary" />
                </div>
                {t('jobs.createJobDialog.title')}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                {jobType === 'job' ? t('jobs.quickCreate') : t('jobs.jobRequests.createJobRequest.dialogTitle')}
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {jobType === null 
              ? t('jobs.createJobDialog.selectType')
              : jobType === 'job'
                ? t('jobs.quickCreateDescription')
                : t('jobs.jobRequests.createJobRequest.dialogDescription')}
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          {jobType === null ? renderTypeSelection() : renderForm()}
        </div>

        {jobType !== null && !hasNoHiringFlows && (
          <DialogFooter className="pt-4 flex-row gap-3 sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              onClick={form.handleSubmit(onSubmit)}
              disabled={isSubmitting || loadingFlows}
              className="flex-1 sm:flex-none min-w-[120px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('jobs.creating')}
                </>
              ) : (
                <>
                  {jobType === 'job' ? (
                    <Plus className="mr-2 h-4 w-4" />
                  ) : (
                    <Send className="mr-2 h-4 w-4" />
                  )}
                  {jobType === 'job' 
                    ? t('jobs.createDraft')
                    : t('jobs.jobRequests.createJobRequest.createRequest')}
                </>
              )}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
