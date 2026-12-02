'use client';

import type React from 'react';

import { Button } from '@/components/ui/button';
import { useTranslation } from '@/components/providers/i18n-provider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage
} from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { toast } from 'sonner';
import * as z from 'zod';
import { Upload, X, FileSpreadsheet, Download, Code, HelpCircle, Loader2 } from 'lucide-react';
import { uploadBulkQuestions } from '@/lib/actions/candidate-result';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface BulkQuestionsUploadDialogProps {
  children?: React.ReactNode;
  assessmentId?: number;
  onUploadSuccess?: (data: any) => void;
  onUploadError?: (error: any) => void;
  defaultQuestionType?: '1' | '2';
}

const uploadSchema = z.object({
  questionsFile: z.string().optional(),
  questionType: z.enum(['1', '2']).default('2')
});

type UploadFormValues = z.infer<typeof uploadSchema>;

function BulkQuestionsUploadDialog({
  children,
  assessmentId,
  onUploadSuccess,
  onUploadError,
  defaultQuestionType = '2'
}: BulkQuestionsUploadDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const form = useForm<UploadFormValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      questionsFile: '',
      questionType: defaultQuestionType
    }
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];
      const validExtensions = ['.xlsx'];

      const isValidType = validTypes.includes(file.type);
      const isValidExtension = validExtensions.some((ext) =>
        file.name.toLowerCase().endsWith(ext)
      );

      if (!isValidType && !isValidExtension) {
        toast.error(t('assessments.questionCreation.bulkUpload.invalidFileType'));
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        // 10MB limit
        toast.error(t('assessments.questionCreation.bulkUpload.fileSizeError'));
        return;
      }

      setExcelFile(file);
      form.setValue('questionsFile', file.name);
    }
  };

  const removeExcelFile = () => {
    setExcelFile(null);
    form.setValue('questionsFile', '');
  };

  const onSubmit = async () => {
    if (!excelFile) {
      toast.error(t('assessments.questionCreation.bulkUpload.selectFileError'));
      return;
    }

    const questionType = form.getValues('questionType');
    setIsLoading(true);
    try {
      // Use the updated uploadBulkQuestions function with proper backend field names
      const response = await uploadBulkQuestions(excelFile, {
        assessmentId,
        questionType: questionType,
        createGroup: 'true',
        groupName: questionType === '1' ? 'Coding_Questions' : 'MCQ_Questions'
      });

      if (response.success) {
        const successMessage = questionType === '1' 
          ? t('assessments.questionCreation.bulkUpload.uploadCodingSuccess')
          : t('assessments.questionCreation.bulkUpload.uploadSuccess');
        toast.success(successMessage);
        setOpen(false);
        form.reset();
        setExcelFile(null);
        onUploadSuccess?.({ ...response, message: successMessage });
      } else {
        toast.error(response.error || t('assessments.questionCreation.bulkUpload.uploadError'));
        onUploadError?.(response.error);
      }
    } catch (error) {
      toast.error(t('assessments.questionCreation.bulkUpload.uploadError'));
      onUploadError?.(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    form.reset();
    setExcelFile(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    const excelFile = files.find((file) => {
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];
      const validExtensions = ['.xlsx'];

      return (
        validTypes.includes(file.type) ||
        validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))
      );
    });

    if (excelFile) {
      if (excelFile.size > 10 * 1024 * 1024) {
        toast.error(t('assessments.questionCreation.bulkUpload.fileSizeError'));
        return;
      }

      setExcelFile(excelFile);
      form.setValue('questionsFile', excelFile.name);
    } else {
      toast.error(t('assessments.questionCreation.bulkUpload.invalidFileType'));
    }
  };

  const downloadSampleFile = () => {
    const questionType = form.getValues('questionType');
    const link = document.createElement('a');
    
    if (questionType === '1') {
      // Coding questions template - you'll need to add this file to public/extra/
      link.href = '/extra/Codex_Coding_Question_Template.xlsx';
      link.download = 'coding-questions-template.xlsx';
    } else {
      // MCQ questions template
      link.href = '/extra/Codex_MCQ_Question_Template.xlsx';
      link.download = 'mcq-questions-template.xlsx';
    }
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getQuestionTypeInfo = () => {
    const questionType = form.watch('questionType');
    if (questionType === '1') {
      return {
        title: t('assessments.questionCreation.bulkUpload.uploadCodingTitle'),
        description: t('assessments.questionCreation.bulkUpload.codingDescription'),
        acceptText: t('assessments.questionCreation.bulkUpload.acceptedFormatsCoding'),
        templateText: t('assessments.questionCreation.bulkUpload.downloadCodingTemplate')
      };
    }
    return {
      title: t('assessments.questionCreation.bulkUpload.uploadMcqTitle'),
      description: t('assessments.questionCreation.bulkUpload.mcqDescription'),
      acceptText: t('assessments.questionCreation.bulkUpload.acceptedFormats'),
      templateText: t('assessments.questionCreation.bulkUpload.downloadTemplate')
    };
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className='sm:max-w-[500px]'>
        <DialogHeader>
          <DialogTitle>{getQuestionTypeInfo().title}</DialogTitle>
          <DialogDescription>
            {getQuestionTypeInfo().description} Download the template to see the required format.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            {/* Question Type Selection */}
            <div className='space-y-2'>
              <Label className='text-sm font-medium'>{t('assessments.questionCreation.bulkUpload.questionType')}</Label>
              <FormField
                control={form.control}
                name='questionType'
                render={({ field }) => (
                  <FormItem>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('assessments.questionCreation.bulkUpload.selectQuestionType')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="2">
                          <div className="flex items-center gap-2">
                            <HelpCircle className="h-4 w-4" />
                            {t('assessments.questionCreation.questionTypes.mcq.name')}
                          </div>
                        </SelectItem>
                        <SelectItem value="1">
                          <div className="flex items-center gap-2">
                            <Code className="h-4 w-4" />
                            {t('assessments.questionCreation.questionTypes.coding.name')}
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* File Upload Area */}
            <div className='space-y-4'>
              <FormField
                control={form.control}
                name='questionsFile'
                render={() => (
                  <FormItem>
                    <FormControl>
                      <div
                        className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                          isDragOver
                            ? 'border-primary bg-primary/5'
                            : 'border-muted-foreground/25'
                        }`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                      >
                        <div className='space-y-3'>
                          <Upload className='text-muted-foreground mx-auto h-8 w-8' />
                          <div className='space-y-2'>
                            <p className='text-sm font-medium'>
                              {t('assessments.questionCreation.bulkUpload.dragDropText')}{' '}
                              <button
                                type='button'
                                className='text-primary hover:underline'
                                onClick={() =>
                                  document
                                    .getElementById('excel-upload')
                                    ?.click()
                                }
                              >
                                {t('assessments.questionCreation.bulkUpload.browseText')}
                              </button>
                            </p>
                            <p className='text-muted-foreground text-xs'>
                              {getQuestionTypeInfo().acceptText}. Maximum file size: 10MB
                            </p>
                          </div>
                        </div>

                        <input
                          id='excel-upload'
                          type='file'
                          accept='.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel'
                          onChange={handleFileUpload}
                          className='hidden'
                        />
                      </div>
                    </FormControl>

                    {excelFile && (
                      <div className='bg-muted mt-3 flex items-center justify-between rounded-md p-3'>
                        <div className='flex items-center gap-2'>
                          <FileSpreadsheet className='h-5 w-5 text-green-600' />
                          <div className='flex flex-col'>
                            <span className='text-sm font-medium'>
                              {excelFile.name}
                            </span>
                            <span className='text-muted-foreground text-xs'>
                              {(excelFile.size / 1024).toFixed(1)} KB
                            </span>
                          </div>
                        </div>
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          onClick={removeExcelFile}
                        >
                          <X className='h-4 w-4' />
                        </Button>
                      </div>
                    )}

                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Download Template Button */}
              <div className='flex items-center justify-center border-t pt-4'>
                <Button
                  type='button'
                  variant='link'
                  size='sm'
                  onClick={downloadSampleFile}
                  className='flex items-center gap-2'
                >
                  <Download className='h-4 w-4' />
                  {getQuestionTypeInfo().templateText}
                </Button>
              </div>

              <div className='text-center'>
                <p className='text-muted-foreground text-xs'>
                  {t('assessments.questionCreation.bulkUpload.helpText')}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={handleClose}
                disabled={isLoading}
              >
                {t('assessments.questionCreation.bulkUpload.cancel')}
              </Button>
              <Button type='submit' disabled={isLoading || !excelFile}>
                {isLoading ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    {t('assessments.questionCreation.bulkUpload.uploading')}
                  </>
                ) : (
                  t('assessments.questionCreation.bulkUpload.uploadQuestions')
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// Create a simple button wrapper for easy server component usage
export function BulkQuestionsUploadButton({
  assessmentId,
  onUploadSuccess,
  onUploadError,
  size = 'sm',
  className = '',
  defaultQuestionType = '2'
}: {
  assessmentId?: number;
  onUploadSuccess?: (data: any) => void;
  onUploadError?: (error: any) => void;
  variant?:
    | 'default'
    | 'destructive'
    | 'outline'
    | 'secondary'
    | 'ghost'
    | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  defaultQuestionType?: '1' | '2';
}) {
  return (
    <BulkQuestionsUploadDialog
      assessmentId={assessmentId}
      onUploadSuccess={onUploadSuccess}
      onUploadError={onUploadError}
      defaultQuestionType={defaultQuestionType}
    >
 
      <Button size={size} className={className}>
        <Upload className='mr-2 h-4 w-4' />
        {/* This will be rendered as children in server components so we use the key directly */}
        Upload Questions In Bulk
      </Button>
    </BulkQuestionsUploadDialog>
  );
}

export { BulkQuestionsUploadDialog };
