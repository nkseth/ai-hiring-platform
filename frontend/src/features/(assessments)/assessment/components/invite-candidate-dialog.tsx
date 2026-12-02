'use client';

import type React from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { toast } from 'sonner';
import * as z from 'zod';
import { Upload, Mail, FileText, X, FileSpreadsheet } from 'lucide-react';

// Define the Assessment type
interface Assessment {
  assessment_id: number;
  assessment_name: string;
  assessment_status: string;
}

interface InviteCandidateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAssessments: Assessment[];
  mode: 'single' | 'bulk';
}

const inviteSchema = z.object({
  assessmentId: z.number().min(1, 'Please select an assessment'),
  email: z
    .string()
    .email('Please enter a valid email')
    .optional()
    .or(z.literal('')),
  emailCsv: z.string().optional()
});

type InviteFormValues = z.infer<typeof inviteSchema>;

export function InviteCandidateDialog({
  open,
  onOpenChange,
  selectedAssessments,
  mode
}: InviteCandidateDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      assessmentId: selectedAssessments[0]?.assessment_id || 0,
      email: '',
      emailCsv: ''
    }
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        toast.error('Please upload a CSV file');
        return;
      }
      setCsvFile(file);

      // Read file content and set to form
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        form.setValue('emailCsv', content);
      };
      reader.readAsText(file);
    }
  };

  const removeCsvFile = () => {
    setCsvFile(null);
    form.setValue('emailCsv', '');
  };

  const onSubmit = async (data: InviteFormValues) => {
    setIsLoading(true);
    try {
      // TODO: Implement API call to invite candidates
      console.log('Invite data:', data);

      if (data.email) {
        toast.success(`Invitation sent to ${data.email}`);
      } else {
        toast.success('Bulk invitations sent successfully');
      }

      onOpenChange(false);
      form.reset();
      setCsvFile(null);
    } catch (error) {
      toast.error('Failed to send invitations');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    form.reset();
    setCsvFile(null);
  };

  const handleSingleInvite = async (email: string | undefined) => {
    if (!email) return;

    setIsLoading(true);
    try {
      // TODO: API call for single invite
      toast.success(`Invitation sent to ${email}`);
      form.setValue('email', '');
    } catch (error) {
      toast.error('Failed to send invitation');
    } finally {
      setIsLoading(false);
    }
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
    const csvFile = files.find(
      (file) => file.type === 'text/csv' || file.name.endsWith('.csv')
    );

    if (csvFile) {
      setCsvFile(csvFile);
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        form.setValue('emailCsv', content);
      };
      reader.readAsText(csvFile);
    } else {
      toast.error('Please upload a CSV file');
    }
  };

  const downloadSampleFile = () => {
    const csvContent =
      'email\ncandidate1@example.com\ncandidate2@example.com\ncandidate3@example.com';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-candidates.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='sm:max-w-[500px]'>
        <DialogHeader>
          <DialogTitle>Invite Candidates</DialogTitle>
          <DialogDescription>
            Send assessment invitations to candidates via email.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            {/* Single Candidate Invite */}
            <div className='space-y-4'>
              <FormField
                control={form.control}
                name='email'
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className='flex gap-2'>
                        <Input
                          placeholder='candidate@example.com'
                          {...field}
                          className='flex-1'
                        />
                        <Button
                          type='button'
                          onClick={() => handleSingleInvite(field.value)}
                          disabled={!field.value || isLoading}
                        >
                          Invite
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            {/* Multiple Candidates Invite */}
            <div className='space-y-4'>
              <FormField
                control={form.control}
                name='emailCsv'
                render={({ field }) => (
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
                        <div className='space-y-2'>
                          <Upload className='text-muted-foreground mx-auto h-8 w-8' />
                          <div className='space-y-1'>
                            <p className='text-sm font-medium'>
                              Drag and drop your CSV file here, or{' '}
                              <button
                                type='button'
                                className='text-primary hover:underline'
                                onClick={() =>
                                  document.getElementById('csv-upload')?.click()
                                }
                              >
                                browse
                              </button>
                            </p>
                            <p className='text-muted-foreground text-xs'>
                              CSV files only. Maximum file size: 5MB
                            </p>
                          </div>
                        </div>

                        <input
                          id='csv-upload'
                          type='file'
                          accept='.csv'
                          onChange={handleFileUpload}
                          className='hidden'
                        />
                      </div>
                    </FormControl>

                    {csvFile && (
                      <div className='bg-muted mt-2 flex items-center justify-between rounded-md p-3'>
                        <div className='flex items-center gap-2'>
                          <FileText className='h-4 w-4' />
                          <span className='text-sm font-medium'>
                            {csvFile.name}
                          </span>
                          <span className='text-muted-foreground text-xs'>
                            ({(csvFile.size / 1024).toFixed(1)} KB)
                          </span>
                        </div>
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          onClick={removeCsvFile}
                        >
                          <X className='h-4 w-4' />
                        </Button>
                      </div>
                    )}

                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className='flex items-center justify-center'>
                <Button
                  type='button'
                  variant='link'
                  size='sm'
                  onClick={downloadSampleFile}
                >
                  <FileSpreadsheet className='mr-2 h-4 w-4' />
                  Download Sample
                </Button>
              </div>
            </div>

            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={isLoading || (!csvFile && !form.getValues('email'))}
              >
                {isLoading ? 'Sending...' : 'Send Invitations'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
