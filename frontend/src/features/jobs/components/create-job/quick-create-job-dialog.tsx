'use client';

import { useState, useCallback } from 'react';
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
import { Loader2, Plus, Sparkles } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createJobDraft } from '@/lib/actions/job';
import { fetchHiringFlow } from '@/lib/actions/metadata';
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
import { fetchJobTitles } from '@/lib/actions/metadata';
import { useEffect } from 'react';
import { toast } from 'sonner';

// Simplified schema - only essential fields for draft creation
const jobDraftSchema = z.object({
  title: z.string().min(3, 'Job title must be at least 3 characters'),
  hiringFlowName: z.string().min(1, 'Please select a hiring flow'),
  orgHiringFlowId: z.number({
    required_error: 'Please select a hiring flow'
  })
});

type JobDraftFormData = z.infer<typeof jobDraftSchema>;

interface HiringFlow {
  id: number;
  name: string;
  isActive: boolean;
}

export function CreateJobDraftDialog() {
  const router = useLocaleRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hiringFlows, setHiringFlows] = useState<HiringFlow[]>([]);
  const [loadingFlows, setLoadingFlows] = useState(false);
  const [hasFetchedFlows, setHasFetchedFlows] = useState(false);
  const { t } = useTranslation();

  const form = useForm<JobDraftFormData>({
    resolver: zodResolver(jobDraftSchema),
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
      const activeFlows = flows.filter((flow: any) => flow.isActive);
      setHiringFlows(activeFlows);

      // Auto-select if only one flow exists
      if (activeFlows.length === 1) {
        form.setValue('hiringFlowName', activeFlows[0].name);
        form.setValue('orgHiringFlowId', activeFlows[0].id);
      }
    } catch (error) {
      toast.error('Failed to load hiring flows');
    } finally {
      setLoadingFlows(false);
      setHasFetchedFlows(true);
    }
  }, [form]);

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
      // Reset form when closing
      form.reset();
      setHasFetchedFlows(false);
      setHiringFlows([]);
    }
  }, [form]);

  const onSubmit = useCallback(async (values: JobDraftFormData) => {
    setIsSubmitting(true);
    try {
      const draftData = {
        title: values.title,
        orgHiringFlowId: values.orgHiringFlowId
      };

      const result = await createJobDraft(draftData);

      if (result.success) {
        // Show success message
        toast.success('Your job draft has been created. Complete the details to publish it.');
        setOpen(false);
        // Navigate to draft page
        router.push(`/dashboard/jobs/${result.data.id}/draft`);
      } else {
        toast.error(result.message || 'Failed to create job draft');
        setIsSubmitting(false);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create job draft');
      setIsSubmitting(false);
    }
  }, [router]);

  const hasNoHiringFlows = hasFetchedFlows && !loadingFlows && hiringFlows.length === 0 && open;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size='lg' className='font-medium'>
          <Plus className='mr-2 h-4 w-4' />
          {t('jobs.create')}
        </Button>
      </DialogTrigger>
      <DialogContent className='sm:max-w-[500px]'>
        <DialogHeader>
          <DialogTitle className='text-2xl font-semibold flex items-center gap-2'>
            <Plus className='h-5 w-5 text-primary' />
            {t('jobs.quickCreate')}
          </DialogTitle>
          <DialogDescription>
            {t('jobs.quickCreateDescription')}
          </DialogDescription>
        </DialogHeader>

        {hasNoHiringFlows ? (
          <Alert className="border-amber-500/30 bg-amber-500/5 dark:border-amber-500/40 dark:bg-amber-500/10">
            <AlertDescription>
              <div className="space-y-3 text-center">
                <div>
                  <p className="text-base font-semibold text-foreground/95">
                    {t('jobs.hiringFlowRequired')}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t('jobs.hiringFlowRequiredDescription')}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setOpen(false);
                    router.push('/dashboard/hiring-flow');
                  }}
                  className="border-amber-500/40 text-foreground/95 hover:bg-amber-500/10"
                >
                  {t('jobs.createHiringFlowFirst')}
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6 py-4'>
              {/* Job Title */}
              <FormField
                control={form.control}
                name='title'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='text-base font-semibold'>
                      {t('jobs.jobTitle')} <span className='text-destructive'>*</span>
                    </FormLabel>
                    <FormControl>
                      <JobTitleCombobox
                        value={field.value}
                        onValueChange={(value) => {
                          field.onChange(value);
                          // Clear validation error when a value is selected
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
                name='hiringFlowName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='text-base font-semibold'>
                      {t('jobs.selectHiringFlow')} <span className='text-destructive'>*</span>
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

              {/* Info Box */}
              <div className='rounded-lg bg-primary/5 p-4 border border-primary/10'>
                <p className='text-sm text-muted-foreground'>
                  <span className='font-medium text-foreground'>💡 {t('jobs.quickTip')}:</span>{' '}
                  {t('jobs.quickCreateTip')}
                </p>
              </div>
            </form>
          </Form>
        )}

        {!hasNoHiringFlows && (
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type='button'
              onClick={form.handleSubmit(onSubmit)}
              disabled={isSubmitting || loadingFlows}
              className='min-w-[140px]'
            >
              {isSubmitting ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {t('jobs.creating')}
                </>
              ) : (
                <>
                  <Sparkles className='mr-2 h-4 w-4' />
                  {t('jobs.createDraft')}
                </>
              )}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
