'use client';

import { useState, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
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
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { updateEmailTemplate } from '@/lib/actions/email-template';
import { HTMLEditor } from '@/components/html-editor';
import {
  CATEGORY_VARIABLES,
  ALL_EMAIL_TEMPLATE_VARIABLES,
  EMAIL_TEMPLATE_CATEGORY_LABELS,
  EMAIL_TYPE_LABELS,
  EMAIL_TYPE_VARIABLES,
  type EmailCategory,
  type CategoryVariable
} from '../constants';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

const formSchema = z.object({
  name: z.string().min(2, 'Template name must be at least 2 characters.'),
  subject: z.string().min(5, 'Subject must be at least 5 characters.'),
  htmlContent: z
    .string()
    .min(10, 'Template content must be at least 10 characters.')
});

type FormData = z.infer<typeof formSchema>;

interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  htmlContent: string;
  textContent: string | null;
  category: string | null;
  emailType: string | null;
}

interface EditEmailTemplateDialogProps {
  template: EmailTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STEP_LABELS = ['Details', 'Content'];
const STEP_DESCRIPTIONS = [
  'Update the template name and email subject',
  'Edit your email content and insert variables'
];

// ── Step 0: Name + Subject ────────────────────────────────────────────────────
function DetailsStep({
  form,
  variables,
  categoryLabel,
  emailTypeLabel
}: {
  form: ReturnType<typeof useForm<FormData>>;
  variables: CategoryVariable[];
  categoryLabel: string;
  emailTypeLabel: string;
}) {
  return (
    <div className='space-y-5'>
      {/* Read-only context badges */}
      <div className='flex items-center gap-2'>
        {categoryLabel && (
          <Badge variant='outline' className='text-xs'>
            {categoryLabel}
          </Badge>
        )}
        {emailTypeLabel && (
          <Badge variant='secondary' className='text-xs'>
            {emailTypeLabel}
          </Badge>
        )}
      </div>

      <FormField
        control={form.control}
        name='name'
        render={({ field }) => (
          <FormItem>
            <FormLabel>Template Name *</FormLabel>
            <FormControl>
              <Input placeholder='e.g. Interview Confirmation — Tech Role' {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name='subject'
        render={({ field }) => (
          <FormItem>
            <FormLabel>Email Subject *</FormLabel>
            <FormControl>
              <Input placeholder='e.g. Your interview is confirmed — {{title}}' {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {variables.length > 0 && (
        <div className='space-y-2'>
          <FormLabel className='text-sm'>
            Available Variables{' '}
            <span className='font-normal text-muted-foreground'>
              (use these in subject and content)
            </span>
          </FormLabel>
          <div className='flex flex-wrap gap-1.5'>
            {variables.map((v) => (
              <Badge
                key={v.variable}
                variant='outline'
                className='cursor-default font-mono text-[11px]'
                title={v.description}
              >
                {`{{${v.variable}}}`}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Step 1: HTML Content Editor ───────────────────────────────────────────────
function ContentStep({
  form,
  variables,
  templateId
}: {
  form: ReturnType<typeof useForm<FormData>>;
  variables: CategoryVariable[];
  templateId: number;
}) {
  const insertVariable = (variable: string) => {
    if ((window as any).insertVariableToEditor) {
      (window as any).insertVariableToEditor(variable);
    }
  };

  return (
    <div className='space-y-5'>
      <FormField
        control={form.control}
        name='htmlContent'
        render={({ field }) => (
          <FormItem>
            <FormLabel>Email Content *</FormLabel>
            <FormControl>
              <HTMLEditor
                key={`edit-email-template-${templateId}`}
                value={field.value}
                onChange={field.onChange}
                placeholder='Write your email template content here...'
                minHeight='380px'
                onVariableInsert={insertVariable}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {variables.length > 0 && (
        <div className='space-y-2'>
          <FormLabel className='text-sm'>Click to insert variable at cursor</FormLabel>
          <div className='flex flex-wrap gap-1.5'>
            {variables.map((v) => (
              <Badge
                key={v.variable}
                variant='secondary'
                className='cursor-pointer font-mono text-[11px] transition-colors hover:bg-primary hover:text-primary-foreground'
                onClick={() => insertVariable(`{{${v.variable}}}`)}
                title={v.description}
              >
                {v.name}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Dialog ───────────────────────────────────────────────────────────────
export function EditEmailTemplateDialog({
  template,
  open,
  onOpenChange
}: EditEmailTemplateDialogProps) {
  const router = useRouter();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const { t } = useTranslation();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: template.name || '',
      subject: template.subject || '',
      htmlContent: template.htmlContent || ''
    }
  });

  const { isSubmitting } = form.formState;

  const variables = useMemo<CategoryVariable[]>(() => {
    const emailType = template.emailType;
    if (emailType && EMAIL_TYPE_VARIABLES[emailType]) {
      return EMAIL_TYPE_VARIABLES[emailType];
    }
    const cat = template.category as EmailCategory | null;
    if (cat && CATEGORY_VARIABLES[cat]) return CATEGORY_VARIABLES[cat];
    return ALL_EMAIL_TEMPLATE_VARIABLES as unknown as CategoryVariable[];
  }, [template.category, template.emailType]);

  const categoryLabel = template.category
    ? EMAIL_TEMPLATE_CATEGORY_LABELS[template.category as EmailCategory] ?? template.category
    : '';
  const emailTypeLabel = template.emailType
    ? EMAIL_TYPE_LABELS[template.emailType] ?? template.emailType
    : '';

  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === STEP_LABELS.length - 1;

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      onOpenChange(newOpen);
      if (!newOpen) {
        setCurrentStepIndex(0);
        form.reset({
          name: template.name || '',
          subject: template.subject || '',
          htmlContent: template.htmlContent || ''
        });
      }
    },
    [onOpenChange, form, template]
  );

  const handleNext = async () => {
    if (currentStepIndex === 0) {
      const valid = await form.trigger(['name', 'subject']);
      if (!valid) return;
    }
    setCurrentStepIndex((prev) => Math.min(prev + 1, STEP_LABELS.length - 1));
  };

  const handleBack = () => {
    setCurrentStepIndex((prev) => Math.max(prev - 1, 0));
  };

  const stripHtmlTags = (html: string) => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
  };

  const onSubmit = async (values: FormData) => {
    try {
      const rawContent = stripHtmlTags(values.htmlContent);
      await updateEmailTemplate(Number(template.id), {
        name: values.name,
        subject: values.subject,
        htmlContent: values.htmlContent,
        textContent: rawContent,
        category: template.category || undefined,
        emailType: template.emailType || undefined
      });
      toast.success(t('emailTemplates.success.updated'));
      onOpenChange(false);
      setCurrentStepIndex(0);
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t('emailTemplates.error.updateFailed'));
    }
  };

    return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[56vw]'>
        <DialogHeader className='shrink-0 space-y-4 pb-4'>
          <div>
            <DialogTitle className='text-xl font-semibold'>
              {t('emailTemplates.edit.title')}
            </DialogTitle>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t(`emailTemplates.edit.stepDescriptions.${STEP_LABELS[currentStepIndex].toLowerCase()}`)}
            </p>
          </div>

           {/* Step indicator — mirrors create dialog */}
           <div className='flex items-center'>
             {STEP_LABELS.map((label, i) => (
               <div key={label} className='flex items-center'>
                 <div className='flex items-center gap-2'>
                   <div
                     className={cn(
                       'flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all',
                       i === currentStepIndex
                         ? 'border-primary bg-primary text-primary-foreground'
                         : i < currentStepIndex
                           ? 'border-primary bg-primary/10 text-primary'
                           : 'border-muted-foreground/30 bg-muted text-muted-foreground'
                     )}
                   >
                     {i < currentStepIndex ? (
                       <Check className='h-4 w-4' />
                     ) : (
                       i + 1
                     )}
                   </div>
                   <span
                     className={cn(
                       'text-sm',
                       i === currentStepIndex
                         ? 'font-semibold'
                         : i < currentStepIndex
                           ? 'font-medium text-primary'
                           : 'text-muted-foreground'
                     )}
                   >
                     {t(`emailTemplates.edit.steps.${label.toLowerCase()}`)}
                   </span>
                 </div>
                {i < STEP_LABELS.length - 1 && (
                  <div
                    className={cn(
                      'mx-3 h-px w-12 transition-colors',
                      i < currentStepIndex ? 'bg-primary' : 'bg-border'
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </DialogHeader>

        <div className='flex-1 overflow-y-auto px-1'>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
              {currentStepIndex === 0 && (
                <DetailsStep
                  form={form}
                  variables={variables}
                  categoryLabel={categoryLabel}
                  emailTypeLabel={emailTypeLabel}
                />
              )}
              {currentStepIndex === 1 && (
                <ContentStep
                  form={form}
                  variables={variables}
                  templateId={template.id}
                />
              )}
            </form>
          </Form>
        </div>

        <Separator />

        <div className='flex shrink-0 justify-between pt-4'>
          <Button
            type='button'
            variant='outline'
            onClick={isFirstStep ? () => onOpenChange(false) : handleBack}
          >
            {isFirstStep ? (
              t('emailTemplates.edit.cancel')
            ) : (
              <>
                <ArrowLeft className='mr-2 h-4 w-4' />
                {t('emailTemplates.edit.back')}
              </>
            )}
          </Button>

          {isLastStep ? (
            <Button
              type='submit'
              onClick={form.handleSubmit(onSubmit)}
              disabled={isSubmitting}
              className='min-w-[120px]'
            >
              {isSubmitting ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {t('emailTemplates.edit.updating')}
                </>
              ) : (
                t('emailTemplates.edit.updateTemplate')
              )}
            </Button>
          ) : (
            <Button type='button' onClick={handleNext}>
              {t('emailTemplates.edit.next')}
              <ArrowRight className='ml-2 h-4 w-4' />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
