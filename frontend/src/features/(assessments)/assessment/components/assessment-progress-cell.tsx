'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import {
  Calendar,
  Clock,
  Shield,
  Target,
  Users,
  UserCheck,
  UserX,
  Play
} from 'lucide-react';
import { useState } from 'react';
import { Assessment } from './assessment-table/column';

interface AssessmentProgressCellProps {
  assessment: Assessment;
}

export function AssessmentProgressCell({
  assessment
}: AssessmentProgressCellProps) {
  const [open, setOpen] = useState(false);
  const summary = assessment.assessment_summary;
  const startDate = new Date(
    assessment.assessment_start_time
  ).toLocaleDateString();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant='ghost' className='h-auto p-1 font-normal'>
          <span className='text-sm font-medium'>
            {summary.passed}/{summary.total_candidates}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className='sm:max-w-[700px]'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <Target className='h-5 w-5' />
            Assessment Overview
          </DialogTitle>
        </DialogHeader>

        <div className='space-y-6 py-4'>
          {/* Assessment Info Header */}
          <div className='space-y-2 text-center'>
            <h3 className='text-lg font-semibold'>
              {assessment.assessment_name}
            </h3>
            <div className='text-muted-foreground flex items-center justify-center gap-4 text-sm'>
              <div className='flex items-center gap-1'>
                <Calendar className='h-4 w-4' />
                <span>{startDate}</span>
              </div>
              <div className='flex items-center gap-1'>
                <Target className='h-4 w-4' />
                <span>Pass: {assessment.assessment_min_percentage}%</span>
              </div>
              <div className='flex items-center gap-1'>
                <Clock className='h-4 w-4' />
                <span>{assessment.assessment_duration}</span>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className='grid grid-cols-2 gap-4 md:grid-cols-4'>
            <div className='rounded-lg border p-4 text-center'>
              <div className='mb-2 flex items-center justify-center gap-2'>
                <Users className='h-5 w-5 text-blue-600' />
                <span className='font-medium'>Total</span>
              </div>
              <div className='text-2xl font-bold'>
                {summary.total_candidates}
              </div>
            </div>

            <div className='rounded-lg border p-4 text-center'>
              <div className='mb-2 flex items-center justify-center gap-2'>
                <UserCheck className='h-5 w-5 text-green-600' />
                <span className='font-medium'>Passed</span>
              </div>
              <div className='text-2xl font-bold text-green-600'>
                {summary.passed}
              </div>
            </div>

            <div className='rounded-lg border p-4 text-center'>
              <div className='mb-2 flex items-center justify-center gap-2'>
                <UserX className='h-5 w-5 text-red-600' />
                <span className='font-medium'>Failed</span>
              </div>
              <div className='text-2xl font-bold text-red-600'>
                {summary.failed}
              </div>
            </div>

            <div className='rounded-lg border p-4 text-center'>
              <div className='mb-2 flex items-center justify-center gap-2'>
                <Play className='h-5 w-5 text-yellow-600' />
                <span className='font-medium'>Started</span>
              </div>
              <div className='text-2xl font-bold text-yellow-600'>
                {summary.started}
              </div>
            </div>
          </div>

          {/* Detailed Breakdown */}
          <div className='space-y-3'>
            <h4 className='text-center font-medium'>
              Candidate Status Breakdown
            </h4>

            <div className='space-y-2'>
              <div className='flex items-center justify-between rounded-lg border p-3'>
                <div className='flex items-center gap-3'>
                  <div className='h-3 w-3 rounded-full border-2 border-gray-400'></div>
                  <span className='font-medium'>Not Started</span>
                </div>
                <Badge variant='secondary' className='font-bold'>
                  {summary.not_started}
                </Badge>
              </div>

              <div className='flex items-center justify-between rounded-lg border p-3'>
                <div className='flex items-center gap-3'>
                  <div className='h-3 w-3 rounded-full border-2 border-blue-500'></div>
                  <span className='font-medium'>In Progress</span>
                </div>
                <Badge
                  variant='outline'
                  className='border-blue-200 font-bold text-blue-700'
                >
                  {summary.started}
                </Badge>
              </div>

              <div className='flex items-center justify-between rounded-lg border p-3'>
                <div className='flex items-center gap-3'>
                  <div className='h-3 w-3 rounded-full border-2 border-red-500'></div>
                  <span className='font-medium'>Failed</span>
                </div>
                <Badge variant='destructive' className='font-bold'>
                  {summary.failed}
                </Badge>
              </div>

              <div className='flex items-center justify-between rounded-lg border p-3'>
                <div className='flex items-center gap-3'>
                  <div className='h-3 w-3 rounded-full border-2 border-green-500'></div>
                  <span className='font-medium'>Passed</span>
                </div>
                <Badge className='border-green-600 font-bold text-white'>
                  {summary.passed}
                </Badge>
              </div>
            </div>
          </div>

          {/* Assessment Settings */}
          <div className='flex items-center justify-center gap-6 border-t pt-4'>
            <div className='flex items-center gap-2'>
              <Shield className='text-muted-foreground h-4 w-4' />
              <span className='text-sm'>Proctoring:</span>
              <Badge
                variant={assessment.is_proctored ? 'default' : 'secondary'}
                className='text-xs'
              >
                {assessment.is_proctored ? 'ENABLED' : 'DISABLED'}
              </Badge>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
