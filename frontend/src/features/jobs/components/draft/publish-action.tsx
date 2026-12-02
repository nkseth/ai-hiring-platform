'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Rocket, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { publishJob, getJobCompletionStatus } from '@/lib/actions/job';
import { toast } from 'sonner';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useTranslation } from '@/components/providers/i18n-provider';
import { CompletionStatus } from './types';

interface PublishActionProps {
  jobId: number;
  job: any;
  onSave?: () => Promise<unknown>;
}

export function PublishAction({ jobId, job, onSave }: PublishActionProps) {
  const router = useLocaleRouter();
  const { t } = useTranslation();
  const [isChecking, setIsChecking] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [completionStatus, setCompletionStatus] = useState<CompletionStatus | null>(null);

  const handlePublishClick = async () => {
    await onSave?.();
    setIsChecking(true);
    try {
      // Check if can publish
      const response = await getJobCompletionStatus(jobId);
      
      // Handle the nested data structure - API returns { success, message, data, timestamp }
      // getJobCompletionStatus returns the full response, so we need to access .data
      const status = response?.data || response;
      setCompletionStatus(status);
      
      if (status?.canPublish === true) {
        setShowDialog(true);
      } else {
        const missingCount = status?.missingFields?.length || 0;
        const fields = status?.missingFields?.join(', ') || t('jobs.required');
        const description = missingCount === 1 
          ? `${t('jobs.draftEditor.completeRequiredFields').replace('{count}', String(missingCount)).replace('{fields}', fields)}`
          : `${t('jobs.draftEditor.completeRequiredFieldsPlural').replace('{count}', String(missingCount)).replace('{fields}', fields)}`;
        
        toast.error(t('jobs.draftEditor.cannotPublishYet'), {
          description
        });
      }
    } catch (error: any) {
      toast.error(t('jobs.draftEditor.failedToCheckStatus'), {
        description: error.message || t('errors.tryAgain')
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      const result = await publishJob(jobId, {});

      if (result.success) {
        toast.success(t('jobs.draftEditor.publishedSuccessfully'), {
          description: t('jobs.draftEditor.publishSuccessDescription')
        });
        router.push('/dashboard/jobs');
      } else {
        toast.error(t('jobs.draftEditor.failedToPublish'), {
          description: result.error || t('errors.tryAgain')
        });
      }
    } catch (error: any) {
      toast.error(t('jobs.draftEditor.failedToPublish'), {
        description: t('errors.tryAgain')
      });
    } finally {
      setIsPublishing(false);
      setShowDialog(false);
    }
  };

  return (
    <>
      <Button
        onClick={handlePublishClick}
        disabled={isChecking || isPublishing}
        size='default'
        className='gap-2'
      >
        {isChecking || isPublishing ? (
          <Loader2 className='h-4 w-4 animate-spin' />
        ) : (
          <Rocket className='h-4 w-4' />
        )}
        {isChecking ? t('jobs.draftEditor.checking') : isPublishing ? t('jobs.draftEditor.publishing') : t('jobs.draftEditor.publishJob')}
      </Button>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('jobs.draftEditor.confirmPublicationTitle')}</DialogTitle>
            <DialogDescription>
              {t('jobs.draftEditor.confirmPublicationDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className='py-4'>
            <div className='space-y-3'>
              {/* Job Title */}
              <div className='flex items-center justify-between gap-4'>
                <span className='text-sm text-muted-foreground whitespace-nowrap'>{t('jobs.jobTitle')}:</span>
                <span 
                  className='font-medium truncate max-w-[250px] text-right' 
                  title={job.title || t('jobs.untitledDraft')}
                >
                  {job.title || t('jobs.untitledDraft')}
                </span>
              </div>

              {/* Job Type */}
              {job.jobType && (
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.jobType')}:</span>
                  <Badge variant='outline'>{job.jobType}</Badge>
                </div>
              )}

              {/* Job Category */}
              {job.jobCategory && (
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.jobCategory')}:</span>
                  <Badge variant='outline'>{job.jobCategory}</Badge>
                </div>
              )}

              {/* Job Industry */}
              {job.jobIndustry && (
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.jobIndustry')}:</span>
                  <Badge variant='outline'>{job.jobIndustry}</Badge>
                </div>
              )}

              {/* Location */}
              {job.location && (
                <div className='flex items-center justify-between gap-4'>
                  <span className='text-sm text-muted-foreground whitespace-nowrap'>{t('jobs.location')}:</span>
                  <span 
                    className='text-sm font-medium truncate max-w-[250px] text-right' 
                    title={job.location}
                  >
                    {job.location}
                  </span>
                </div>
              )}

              {/* Salary Range */}
              {(job.salaryMin || job.salaryMax) && (
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.salary')}:</span>
                  <span className='text-sm font-medium'>
                    {job.salaryMin && job.salaryMax
                      ? `${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()}${job.jobCurrency ? ` ${job.jobCurrency}` : ''}`
                      : job.salaryMin
                      ? `${job.salaryMin.toLocaleString()}+${job.jobCurrency ? ` ${job.jobCurrency}` : ''}`
                      : job.salaryMax
                      ? `Up to ${job.salaryMax.toLocaleString()}${job.jobCurrency ? ` ${job.jobCurrency}` : ''}`
                      : ''}
                  </span>
                </div>
              )}

              {/* Total Openings */}
              {job.totalOpening && (
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.totalOpenings')}:</span>
                  <Badge variant='secondary'>{job.totalOpening}</Badge>
                </div>
              )}

              {/* Education Level */}
              {job.maxEducation && (
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.education')}:</span>
                  <Badge variant='outline'>{job.maxEducation}</Badge>
                </div>
              )}

              {/* Skills */}
              {job.skills && job.skills.length > 0 && (
                <div className='flex flex-col gap-2'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.skills')}:</span>
                  <div className='flex flex-wrap gap-1'>
                    {job.skills.slice(0, 5).map((skill: string, index: number) => (
                      <Badge key={index} variant='secondary' className='text-xs'>
                        {skill}
                      </Badge>
                    ))}
                    {job.skills.length > 5 && (
                      <Badge variant='secondary' className='text-xs'>
                        +{job.skills.length - 5} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              {/* Joining Date */}
              {job.joiningDate && (
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.joiningDate')}:</span>
                  <span className='text-sm font-medium'>{new Date(job.joiningDate).toLocaleDateString()}</span>
                </div>
              )}

              {/* Expiry Date */}
              {job.expiryDate && (
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.expiryDate')}:</span>
                  <span className='text-sm font-medium'>{new Date(job.expiryDate).toLocaleDateString()}</span>
                </div>
              )}

              {/* Completion Status */}
              {completionStatus?.completionPercentage !== undefined && (
                <div className='flex items-center justify-between pt-2 border-t'>
                  <span className='text-sm text-muted-foreground'>{t('jobs.draftEditor.completionPercentage')}:</span>
                  <Badge variant={completionStatus?.canPublish ? 'default' : 'destructive'}>
                    {completionStatus?.completionPercentage}%
                  </Badge>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setShowDialog(false)} disabled={isPublishing}>
              {t('jobs.draftEditor.cancel')}
            </Button>
            <Button
              onClick={handlePublish}
              disabled={isPublishing}
              className='bg-gradient-to-r from-primary to-primary/80'
            >
              {isPublishing ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {t('jobs.draftEditor.publishing')}
                </>
              ) : (
                <>
                  <Rocket className='mr-2 h-4 w-4' />
                  {t('jobs.confirmAndPublish')}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
