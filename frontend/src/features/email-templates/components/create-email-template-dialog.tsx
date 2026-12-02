'use client';

import { useState, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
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
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Plus, Loader2, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { toast } from 'sonner'
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { createEmailTemplate } from '@/lib/actions/email-template';
import { HTMLEditor } from '@/components/html-editor';
import {
  ORG_MANAGEABLE_CATEGORIES,
  EMAIL_TEMPLATE_CATEGORY_LABELS,
  EMAIL_CATEGORY_DESCRIPTIONS,
  CATEGORY_VARIABLES,
  EMAIL_CATEGORY_EMAIL_TYPES,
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
    .min(10, 'Template content must be at least 10 characters.'),
  category: z.string().min(1, 'Please select a category.'),
  emailType: z.string().min(1, 'Please select an email type.'),
  textContent: z.string().optional()
});

type FormData = z.infer<typeof formSchema>;

const STEP_LABELS = ['Category', 'Details', 'Content'];
const STEP_DESCRIPTIONS = [
  'Choose the category and email type for your template',
  'Set template name, subject, and variables',
  'Write your email content'
];

// --- Step 0: Category + Email Type Selection ---
function CategoryStep({
  selectedCategory,
  selectedEmailType,
  onSelectCategory,
  onSelectEmailType
}: {
  selectedCategory: string;
  selectedEmailType: string;
  onSelectCategory: (cat: EmailCategory) => void;
  onSelectEmailType: (type: string) => void;
}) {
  const emailTypes = selectedCategory
    ? EMAIL_CATEGORY_EMAIL_TYPES[selectedCategory as EmailCategory] || []
    : [];
  const { t } = useTranslation();

  return (
    <div className='space-y-6'>
      <div>
        <FormLabel className='text-sm font-medium'>Select Category</FormLabel>
        <div className='mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3'>
          {ORG_MANAGEABLE_CATEGORIES.map((category) => (
            <button
              key={category}
              type='button'
              onClick={() => onSelectCategory(category)}
              className={cn(
                'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all',
                'hover:border-primary/60 hover:bg-accent',
                selectedCategory === category
                  ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                  : 'border-border bg-background'
              )}
            >
              <span className='text-sm font-medium'>
                {EMAIL_TEMPLATE_CATEGORY_LABELS[category]}
              </span>
              <span className='line-clamp-2 text-[11px] text-muted-foreground'>
                {EMAIL_CATEGORY_DESCRIPTIONS[category]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {selectedCategory && emailTypes.length > 0 && (
        <div>
          <FormLabel className='text-sm font-medium'>
            Email Type{' '}
            <span className='font-normal text-muted-foreground'>
              (select the specific email this template targets)
            </span>
          </FormLabel>
          <div className='mt-3 flex flex-wrap gap-2'>
            {emailTypes.map((type) => (
              <Badge
                key={type}
                variant={selectedEmailType === type ? 'default' : 'outline'}
                className='cursor-pointer text-xs'
                onClick={() => onSelectEmailType(type)}
              >
                {EMAIL_TYPE_LABELS[type] || type}
              </Badge>
            ))}
          </div>
          {!selectedEmailType && (
            <p className='mt-2 text-[11px] text-muted-foreground'>
              Please select a specific email type above.
            </p>
          )}
        </div>
      )}

      {selectedCategory && emailTypes.length === 0 && (
        <p className='text-sm text-muted-foreground'>
          {t('emailTemplates.create.noEmailTypes')}{' '}
          <strong>
            {EMAIL_TEMPLATE_CATEGORY_LABELS[selectedCategory as EmailCategory]}
          </strong>
        </p>
      )}
    </div>
  );
}

// --- Step 1: Name, Subject, Variables ---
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
      <div className='flex items-center gap-2'>
        <Badge variant='outline' className='text-xs'>
          {categoryLabel}
        </Badge>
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

// --- Step 2: HTML Content Editor ---
function ContentStep({
  form,
  variables
}: {
  form: ReturnType<typeof useForm<FormData>>;
  variables: CategoryVariable[];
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
          <FormLabel className='text-sm'>
            Click to insert variable at cursor
          </FormLabel>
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

// --- Main Dialog ---

export function CreateEmailTemplateDialog() {
  const [open, setOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const router = useRouter();
  const { t } = useTranslation();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      subject: '',
      htmlContent: '',
      category: '',
      emailType: '',
      textContent: ''
    }
  });

  const { isSubmitting } = form.formState;
  const selectedCategory = form.watch('category') as EmailCategory;
  const selectedEmailType = form.watch('emailType') || '';

  const variables = useMemo(
    () => {
      if (selectedEmailType && EMAIL_TYPE_VARIABLES[selectedEmailType]) {
        return EMAIL_TYPE_VARIABLES[selectedEmailType];
      }
      return selectedCategory ? CATEGORY_VARIABLES[selectedCategory] ?? [] : [];
    },
    [selectedCategory, selectedEmailType]
  );

  const categoryLabel = selectedCategory
    ? EMAIL_TEMPLATE_CATEGORY_LABELS[selectedCategory] ?? selectedCategory
    : '';

  const emailTypeLabel = selectedEmailType
    ? EMAIL_TYPE_LABELS[selectedEmailType] ?? selectedEmailType
    : '';

  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === STEP_LABELS.length - 1;

  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
      setCurrentStepIndex(0);
    }
  }, [form]);

  const handleNext = async () => {
    if (currentStepIndex === 0) {
      const valid = await form.trigger('category');
      if (!valid || !selectedCategory) {
        toast.error(t('emailTemplates.create.validation.selectCategory'));
        return;
      }
      // Check email type required (for categories that have types)
      const emailTypes = EMAIL_CATEGORY_EMAIL_TYPES[selectedCategory] || [];
      if (emailTypes.length > 0 && !selectedEmailType) {
        toast.error(t('emailTemplates.create.validation.selectEmailType'));
        return;
      }
    }
    if (currentStepIndex === 1) {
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

      await createEmailTemplate({
        name: values.name,
        subject: values.subject,
        htmlContent: values.htmlContent,
        textContent: values.textContent || rawContent,
        category: values.category || undefined,
        emailType: values.emailType || undefined
      });
      toast.success(t('emailTemplates.success.created'));
      setOpen(false);
      form.reset();
      setCurrentStepIndex(0);
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t('emailTemplates.error.createFailed'));
    }
  };

    return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className='mr-2 h-4 w-4' />
          {t('emailTemplates.create.addTemplate')}
        </Button>
      </DialogTrigger>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[56vw]'>
        <DialogHeader className='flex-shrink-0 space-y-4 pb-4'>
          <div>
            <DialogTitle className='text-xl font-semibold'>
              {t('emailTemplates.create.title')}
            </DialogTitle>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t(`emailTemplates.create.stepDescriptions.${STEP_LABELS[currentStepIndex].toLowerCase()}`)}
            </p>
          </div>

           {/* Step indicator */}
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
                     {t(`emailTemplates.create.steps.${label.toLowerCase()}`)}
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
                <CategoryStep
                  selectedCategory={selectedCategory}
                  selectedEmailType={selectedEmailType}
                  onSelectCategory={(cat) => {
                    form.setValue('category', cat);
                    const emailTypes = EMAIL_CATEGORY_EMAIL_TYPES[cat] || [];
                    if (emailTypes.length > 0) {
                      form.setValue('emailType', emailTypes[0]);
                    } else {
                      form.setValue('emailType', '');
                    }
                  }}
                  onSelectEmailType={(type) => form.setValue('emailType', type)}
                />
              )}
              {currentStepIndex === 1 && (
                <DetailsStep
                  form={form}
                  variables={variables}
                  categoryLabel={categoryLabel}
                  emailTypeLabel={emailTypeLabel}
                />
              )}
              {currentStepIndex === 2 && (
                <ContentStep form={form} variables={variables} />
              )}
            </form>
          </Form>
        </div>

        <Separator />

        <div className='flex shrink-0 justify-between pt-4'>
          <Button
            type='button'
            variant='outline'
            onClick={isFirstStep ? () => setOpen(false) : handleBack}
          >
            {isFirstStep ? (
              t('emailTemplates.create.cancel')
            ) : (
              <>
                <ArrowLeft className='mr-2 h-4 w-4' />
                {t('emailTemplates.create.back')}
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
                  {t('emailTemplates.create.creating')}
                </>
              ) : (
                t('emailTemplates.create.createTemplate')
              )}
            </Button>
          ) : (
            <Button type='button' onClick={handleNext}>
              {t('emailTemplates.create.next')}
              <ArrowRight className='ml-2 h-4 w-4' />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
