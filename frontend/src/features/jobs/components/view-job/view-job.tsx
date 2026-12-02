'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  MapPin,
  Calendar,
  Users,
  DollarSign,
  Briefcase,
  Building,
  BookOpen,
  Eye,
  Clock,
  Target,
  Settings,
  Loader2
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { getJob } from '@/lib/actions/job';
import { JobSettingsUpdateDialog } from './job-setting-update';


interface JobDetailsDialogProps {
  job: any,
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export function JobDetailsDialog({ 
  job: initialJob, 
  open: externalOpen, 
  onOpenChange: externalOnOpenChange, 
  trigger 
}: JobDetailsDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [jobData, setJobData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = externalOnOpenChange || setInternalOpen;

  const fetchJob = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getJob(initialJob.id);
      if (result.success && result.data) {
        setJobData(result.data);
      }
    } catch (error) {
      console.error('Error fetching job:', error);
    } finally {
      setLoading(false);
    }
  }, [initialJob.id]);

  useEffect(() => {
    if (open && initialJob.id) {
      fetchJob();
    }
  }, [open, initialJob.id, fetchJob]);

  const job = jobData || initialJob;

  const getSettingValue = (settingType: string, field: string, defaultValue: any = 0) => {
    const setting = job.jobSettings?.find((s: any) => s.settingType === settingType);
    return setting?.[field] ?? defaultValue;
  };

  const handleSettingsUpdate = () => {
    fetchJob();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        {trigger && (
          <DialogTrigger asChild>
            {trigger}
          </DialogTrigger>
        )}
        {!trigger && externalOpen === undefined && (
          <DialogTrigger asChild>
            <Button variant='outline' size='sm'>
              <Eye className='mr-2 h-4 w-4' />
              View Details
            </Button>
          </DialogTrigger>
        )}
        <DialogContent className='max-h-[90vh] overflow-hidden md:min-w-3xl lg:min-w-5xl'>
          <DialogHeader className='pb-6'>
            <div className='flex items-start justify-between'>
              <div className='flex-1'>
                <DialogTitle className='text-2xl font-bold'>{job.title}</DialogTitle>
                <DialogDescription className='flex flex-wrap items-center gap-4 text-base'>
                  <span className='flex items-center gap-2'>
                    <MapPin className='h-4 w-4' />
                    {job.location}
                  </span>
                  <span className='flex items-center gap-2'>
                    <Building className='h-4 w-4' />
                    {job.jobCategory}
                  </span>
                  <span className='flex items-center gap-2'>
                    <Briefcase className='h-4 w-4' />
                    {job.jobType}
                  </span>
                  <span className='flex items-center gap-2'>
                    <Target className='h-4 w-4' />
                    {job.jobIndustry}
                  </span>
                </DialogDescription>
              </div>
              <Button 
                variant='outline' 
                size='sm'
                onClick={() => setSettingsDialogOpen(true)}
              >
                <Settings className='mr-2 h-4 w-4' />
                Settings
              </Button>
            </div>
          </DialogHeader>

          {loading ? (
            <div className='flex h-64 items-center justify-center'>
              <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
            </div>
          ) : (
            <div className='max-h-[70vh] space-y-8 overflow-y-auto'>
              {/* Key Information Grid */}
              <div className='grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4'>
                <div className='space-y-2'>
                  <div className='text-muted-foreground flex items-center gap-2 text-sm font-medium'>
                    <DollarSign className='h-4 w-4' />
                    Salary Range
                  </div>
                  <div className='text-xl font-bold text-green-600'>
                    {job.salaryMin && job.salaryMax
                      ? `${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()}${job.jobCurrency ? ` ${job.jobCurrency}` : ''}`
                      : job.salaryMin
                      ? `${job.salaryMin.toLocaleString()}+${job.jobCurrency ? ` ${job.jobCurrency}` : ''}`
                      : job.salaryMax
                      ? `Up to ${job.salaryMax.toLocaleString()}${job.jobCurrency ? ` ${job.jobCurrency}` : ''}`
                      : 'N/A'}
                  </div>
                  <div className='text-muted-foreground text-sm'>
                    Annual compensation
                  </div>
                </div>

                <div className='space-y-2'>
                  <div className='text-muted-foreground flex items-center gap-2 text-sm font-medium'>
                    <Users className='h-4 w-4' />
                    Openings
                  </div>
                  <div className='text-xl font-bold text-blue-600'>
                    {job.totalOpening}
                  </div>
                  <div className='text-muted-foreground text-sm'>
                    {job.totalOpening === 1
                      ? 'Position available'
                      : 'Positions available'}
                  </div>
                </div>

                <div className='space-y-2'>
                  <div className='text-muted-foreground flex items-center gap-2 text-sm font-medium'>
                    <Calendar className='h-4 w-4' />
                    Start Date
                  </div>
                  <div className='text-lg font-semibold'>
                    {formatDate(job.joiningDate)}
                  </div>
                  <div className='text-muted-foreground text-sm'>
                    Expected joining
                  </div>
                </div>

                <div className='space-y-2'>
                  <div className='text-muted-foreground flex items-center gap-2 text-sm font-medium'>
                    <Clock className='h-4 w-4' />
                    Deadline
                  </div>
                  <div className='text-lg font-semibold'>
                    {formatDate(job.expiryDate)}
                  </div>
                  <div className='text-muted-foreground text-sm'>
                    Application closes
                  </div>
                </div>
              </div>

              <Separator />

              {/* Job Settings Section */}
              {jobData?.jobSettings && (
                <>
                  <div className='space-y-6'>
                    <h3 className='flex items-center gap-2 text-lg font-semibold'>
                      <Settings className='h-5 w-5' />
                      Job Settings
                    </h3>

                    <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                      {/* Sourcing Settings */}
                      <div className='bg-muted/30 rounded-lg p-4 space-y-2'>
                        <h4 className='font-medium'>Sourcing</h4>
                        <div className='space-y-1 text-sm'>
                          <div className='flex justify-between'>
                            <span className='text-muted-foreground'>Auto Progress:</span>
                            <Badge variant={getSettingValue('SOURCING', 'autoStartProgress') ? 'default' : 'secondary'}>
                              {getSettingValue('SOURCING', 'autoStartProgress') ? 'On' : 'Off'}
                            </Badge>
                          </div>
                          {getSettingValue('SOURCING', 'autoStartProgress') && (
                            <div className='flex justify-between'>
                              <span className='text-muted-foreground'>Threshold:</span>
                              <span className='font-medium'>{getSettingValue('SOURCING', 'autoPassScore')}%</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Screening Settings */}
                      <div className='bg-muted/30 rounded-lg p-4 space-y-2'>
                        <h4 className='font-medium'>Screening</h4>
                        <div className='space-y-1 text-sm'>
                          <div className='flex justify-between'>
                            <span className='text-muted-foreground'>Auto Progress:</span>
                            <Badge variant={getSettingValue('SCREENING', 'autoStartProgress') ? 'default' : 'secondary'}>
                              {getSettingValue('SCREENING', 'autoStartProgress') ? 'On' : 'Off'}
                            </Badge>
                          </div>
                          {getSettingValue('SCREENING', 'autoStartProgress') && (
                            <div className='flex justify-between'>
                              <span className='text-muted-foreground'>Threshold:</span>
                              <span className='font-medium'>{getSettingValue('SCREENING', 'autoPassScore')}%</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Interview Settings */}
                      <div className='bg-muted/30 rounded-lg p-4 space-y-2'>
                        <h4 className='font-medium'>Interview</h4>
                        <div className='space-y-1 text-sm'>
                          <div className='flex justify-between'>
                            <span className='text-muted-foreground'>Auto Progress:</span>
                            <Badge variant={getSettingValue('INTERVIEW', 'autoStartProgress') ? 'default' : 'secondary'}>
                              {getSettingValue('INTERVIEW', 'autoStartProgress') ? 'On' : 'Off'}
                            </Badge>
                          </div>
                          {getSettingValue('INTERVIEW', 'autoStartProgress') && (
                            <div className='flex justify-between'>
                              <span className='text-muted-foreground'>Threshold:</span>
                              <span className='font-medium'>{getSettingValue('INTERVIEW', 'autoPassScore')}%</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Offer Settings */}
                      <div className='bg-muted/30 rounded-lg p-4 space-y-2'>
                        <h4 className='font-medium'>Offer</h4>
                        <div className='space-y-1 text-sm'>
                          <div className='flex justify-between'>
                            <span className='text-muted-foreground'>Auto Progress:</span>
                            <Badge variant={getSettingValue('OFFER', 'autoStartProgress') ? 'default' : 'secondary'}>
                              {getSettingValue('OFFER', 'autoStartProgress') ? 'On' : 'Off'}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Hiring Settings */}
                      <div className='bg-muted/30 rounded-lg p-4 space-y-2'>
                        <h4 className='font-medium'>Hiring</h4>
                        <div className='space-y-1 text-sm'>
                          <div className='flex justify-between'>
                            <span className='text-muted-foreground'>Auto Progress:</span>
                            <Badge variant={getSettingValue('HIRING', 'autoStartProgress') ? 'default' : 'secondary'}>
                              {getSettingValue('HIRING', 'autoStartProgress') ? 'On' : 'Off'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Separator />
                </>
              )}

              {/* Requirements Section */}
              <div className='space-y-6'>
                <h3 className='flex items-center gap-2 text-lg font-semibold'>
                  <BookOpen className='h-5 w-5' />
                  Requirements
                </h3>

                <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                  <div className='space-y-3'>
                    <h4 className='text-muted-foreground font-medium'>
                      Education Level
                    </h4>
                    <Badge variant='outline' className='px-3 py-1 text-sm'>
                      {job.maxEducation}
                    </Badge>
                  </div>

                  <div className='space-y-3'>
                    <h4 className='text-muted-foreground font-medium'>
                      Required Skills
                    </h4>
                    <div className='flex flex-wrap gap-2'>
                      {Array.isArray(job?.skills) ? job.skills.map((skill: string, index: number) => (
                        <Badge key={index} variant='secondary' className='text-sm'>
                          {skill}
                        </Badge>
                      )) : Array.isArray(job?.skills?.skills) ? job.skills.skills.map((skill: string, index: number) => (
                        <Badge key={index} variant='secondary' className='text-sm'>
                          {skill}
                        </Badge>
                      )) : (
                        <span className='text-muted-foreground text-sm'>
                          No specific skills listed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Job Description */}
              <div className='space-y-4'>
                <h3 className='text-lg font-semibold'>Job Description</h3>
                <div className='bg-muted/30 rounded-lg p-6'>
                  <div
                    className='prose prose-sm job-description-content max-w-none leading-relaxed'
                    dangerouslySetInnerHTML={{ __html: job.description || '' }}
                  />
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Settings Update Dialog */}
      {jobData && (
        <JobSettingsUpdateDialog
          jobId={job.id}
          jobSettings={jobData.jobSettings}
          open={settingsDialogOpen}
          onOpenChange={setSettingsDialogOpen}
          onUpdate={handleSettingsUpdate}
        />
      )}
    </>
  );
}