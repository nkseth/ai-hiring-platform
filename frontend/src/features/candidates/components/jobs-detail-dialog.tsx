'use client';

import React, { useState } from 'react';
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
  Briefcase,
  Building,
  BookOpen,
  Eye,
  Clock,
  Target
} from 'lucide-react';
import { formatDate } from '@/lib/format';

import { useTranslation } from '@/components/providers/i18n-provider';

interface JobDetailsDialogProps {
  job: {
    id: number;
    title: string;
    description?: string;
    location?: string;
    jobCategory?: string;
    jobType?: string;
    jobIndustry?: string;
    jobCurrency?: string;
    joiningDate?: string;
    expiryDate?: string;
    totalOpening?: number;
    maxEducation?: string;
    salaryMin?: number;
    salaryMax?: number;
    openings?: number;
    education?: number;
    experience?: number;
    postedDate?: string;
    deadline?: string;
    skills?: string[] | {skills : string[]};
    requirements?: string[];
    responsibilities?: string[];
    aboutCompany?: string;
    [key: string]: any;
  };
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export function JobDetailsDialog({ job, open: externalOpen, onOpenChange: externalOnOpenChange, trigger }: JobDetailsDialogProps) {
  const { t } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(false);
  
  // Use external state if provided, otherwise use internal state
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = externalOnOpenChange || setInternalOpen;

  return (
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
            {t('jobs.viewDetails')}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className='max-h-[90vh] overflow-hidden md:min-w-3xl lg:min-w-5xl'>
        <DialogHeader className='pb-6'>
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
        </DialogHeader>

        <div className='max-h-[70vh] space-y-8 overflow-y-auto'>
          {/* Key Information Grid */}
          <div className='grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4'>
            <div className='space-y-2'>
              <div className='text-muted-foreground flex items-center gap-2 text-sm font-medium'>
                {t('jobs.jobDetails.salaryRange')}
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
                {t('jobs.jobDetails.annualCompensation')}
              </div>
            </div>

            <div className='space-y-2'>
              <div className='text-muted-foreground flex items-center gap-2 text-sm font-medium'>
                <Users className='h-4 w-4' />
                {t('jobs.jobDetails.openings')}
              </div>
              <div className='text-xl font-bold text-blue-600'>
                {job.totalOpening}
              </div>
              <div className='text-muted-foreground text-sm'>
                {job.totalOpening === 1
                  ? t('jobs.jobDetails.positionAvailable')
                  : t('jobs.jobDetails.positionsAvailable')}
              </div>
            </div>

            <div className='space-y-2'>
              <div className='text-muted-foreground flex items-center gap-2 text-sm font-medium'>
                <Calendar className='h-4 w-4' />
                {t('jobs.jobDetails.startDate')}
              </div>
              <div className='text-lg font-semibold'>
                {formatDate(job.joiningDate)}
              </div>
              <div className='text-muted-foreground text-sm'>
                {t('jobs.jobDetails.expectedJoining')}
              </div>
            </div>

            <div className='space-y-2'>
              <div className='text-muted-foreground flex items-center gap-2 text-sm font-medium'>
                <Clock className='h-4 w-4' />
                {t('jobs.jobDetails.deadline')}
              </div>
              <div className='text-lg font-semibold'>
                {formatDate(job.expiryDate)}
              </div>
              <div className='text-muted-foreground text-sm'>
                {t('jobs.jobDetails.applicationCloses')}
              </div>
            </div>
          </div>

          <Separator />

          {/* Requirements Section */}
          <div className='space-y-6'>
            <h3 className='flex items-center gap-2 text-lg font-semibold'>
              <BookOpen className='h-5 w-5' />
              {t('jobs.jobDetails.requirements')}
            </h3>

            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
              <div className='space-y-3'>
                <h4 className='text-muted-foreground font-medium'>
                  {t('jobs.jobDetails.educationLevel')}
                </h4>
                <Badge variant='outline' className='px-3 py-1 text-sm'>
                  {job.maxEducation}
                </Badge>
              </div>

              <div className='space-y-3'>
                <h4 className='text-muted-foreground font-medium'>
                  {t('jobs.jobDetails.requiredSkills')}
                </h4>
                <div className='flex flex-wrap gap-2'>
                  {Array.isArray(job?.skills) ? job.skills.map((skill: string, index: number) => (
                    <Badge key={index} variant='secondary' className='text-sm'>
                      {skill}
                    </Badge>
                  )) :
                  Array.isArray(job?.skills?.skills) ? job.skills.skills.map((skill: string, index: number) => (
                    <Badge key={index} variant='secondary' className='text-sm'>
                      {skill}
                    </Badge>
                  )) :
                  (
                      <span className='text-muted-foreground text-sm'>
                        {t('jobs.jobDetails.noSpecificSkills')}
                      </span>
                    )}
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Job Description */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('jobs.jobDetails.jobDescription')}</h3>
            <div className='bg-muted/30 rounded-lg p-6'>
              <div
                className='prose prose-sm job-description-content max-w-none leading-relaxed'
                dangerouslySetInnerHTML={{ __html: job.description || '' }}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
