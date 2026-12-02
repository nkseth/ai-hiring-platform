'use client';

import { useState, useEffect } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { updateTemplate, generateOfferTemplate } from '@/lib/actions/template';
import { HTMLEditor } from '@/components/html-editor';

const TEMPLATE_VARIABLES = [
  {
    name: 'Full Name',
    value: '{fullName}',
    description: "Employee's full name"
  },
  {
    name: 'First Name',
    value: '{firstName}',
    description: "Employee's first name"
  },
  {
    name: 'Last Name',
    value: '{lastName}',
    description: "Employee's last name"
  },
  { name: 'Position', value: '{position}', description: 'Job position/title' },
  {
    name: 'Company Name',
    value: '{companyName}',
    description: 'Name of the company'
  },
  { name: 'CTC', value: '{ctc}', description: 'Cost to company/salary' },
  {
    name: 'Start Date',
    value: '{startDate}',
    description: 'Employment start date'
  },
  { name: 'Department', value: '{department}', description: 'Department name' },
  {
    name: 'Manager Name',
    value: '{managerName}',
    description: "Direct manager's name"
  },
  {
    name: 'Work Location',
    value: '{workLocation}',
    description: 'Office location'
  },
  { name: 'Email', value: '{email}', description: "Employee's email address" },
  { name: 'Phone', value: '{phone}', description: "Employee's phone number" }
];

const formSchema = z.object({
  name: z.string().min(2, 'Template name must be at least 2 characters.'),
  template: z
    .string()
    .min(10, 'Template content must be at least 10 characters.'),
  other: z.string().min(2, 'Notes must be at least 2 characters.')
});

type FormData = z.infer<typeof formSchema>;

interface Template {
  id: number;
  name: string;
  template: string;
  other: string;
  raw?: string;
}

interface EditTemplateDialogProps {
  template: Template;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditTemplateDialog({
  template,
  open,
  onOpenChange
}: EditTemplateDialogProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const router = useRouter();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      template: '',
      other: ''
    }
  });

  const { isSubmitting } = form.formState;

  // Reset form data when dialog opens or template changes
  useEffect(() => {
    if (open && template) {
      // Use setTimeout to ensure the form is properly initialized
      setTimeout(() => {
        form.reset({
          name: template.name || '',
          template: template.template || '',
          other: template.other || ''
        });
      }, 100);
    }
  }, [open, template, form]);

  const insertVariable = (variable: string) => {
    // Use the global function exposed by HTMLEditor
    if ((window as any).insertVariableToEditor) {
      (window as any).insertVariableToEditor(variable);
    }
  };

  const generateWithAI = async () => {
    try {
      setIsGenerating(true);
      const response = await generateOfferTemplate(TEMPLATE_VARIABLES);
      form.setValue('template', response.template);
      toast.success('Template generated successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate template');
    } finally {
      setIsGenerating(false);
    }
  };

  // Strip HTML tags from content before submission
  const stripHtmlTags = (html: string) => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
  };

  const onSubmit = async (values: FormData) => {
    try {
      console.log('Submitting update with values:', values);
      console.log('Template ID:', template.id);

      // Strip HTML tags from template content and extract as raw content
      const rawContent = stripHtmlTags(values.template);

      const updateData = {
        name: values.name,
        template: values.template,
        other: values.other,
        raw: rawContent
      };

      console.log('Update data:', updateData);

      await updateTemplate(Number(template.id), updateData);
      toast.success('Template updated successfully');
      onOpenChange(false);
      router.refresh();
    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error.message || 'Failed to update template');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[60vw]'>
        <DialogHeader className='flex-shrink-0 pb-4'>
          <DialogTitle className='text-xl font-semibold'>
            Edit Template
          </DialogTitle>
          <p className='text-muted-foreground text-sm'>
            Update your offer letter template
          </p>
        </DialogHeader>

        <div className='flex-1 overflow-y-auto px-1'>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Template Name *</FormLabel>
                    <FormControl>
                      <Input placeholder='Enter template name...' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='other'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder='Enter template notes or description...'
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='template'
                render={({ field }) => (
                  <FormItem>
                    <div className='flex items-center justify-between'>
                      <FormLabel>Template Content *</FormLabel>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={generateWithAI}
                        disabled={isGenerating}
                      >
                        {isGenerating ? (
                          <>
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Sparkles className='mr-2 h-4 w-4' />
                            Generate with AI
                          </>
                        )}
                      </Button>
                    </div>
                    <FormControl>
                      <div className='max-h-96 overflow-y-auto'>
                        <HTMLEditor
                          key={`edit-template-${template.id}-${open ? 'open' : 'closed'}`}
                          value={field.value}
                          onChange={field.onChange}
                          placeholder='Enter your template content here...'
                          minHeight='300px'
                          onVariableInsert={insertVariable}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className='space-y-3'>
                <FormLabel>Available Variables</FormLabel>
                <p className='text-muted-foreground text-sm'>
                  Click on any variable below to insert it at your cursor
                  position in the template
                </p>
                <div className='flex flex-wrap gap-2'>
                  {TEMPLATE_VARIABLES.map((variable) => (
                    <Badge
                      key={variable.value}
                      variant='secondary'
                      className='hover:bg-primary hover:text-primary-foreground cursor-pointer transition-colors'
                      onClick={() => insertVariable(variable.value)}
                      title={variable.description}
                    >
                      {variable.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </form>
          </Form>
        </div>

        <Separator />

        <div className='flex flex-shrink-0 justify-end space-x-2 pt-4'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type='submit'
            onClick={form.handleSubmit(onSubmit)}
            disabled={isSubmitting}
            className='min-w-[120px]'
          >
            {isSubmitting ? (
              <>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                Updating...
              </>
            ) : (
              'Update Template'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
