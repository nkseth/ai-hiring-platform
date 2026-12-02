'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  XCircle,
  FileText,
  Camera
} from 'lucide-react';
import { useState } from 'react';
import { mockCandidateDetails } from './assessment-candidate-table/columns';

interface Candidate {
  id: number;
  username: string;
  email: string;
  time_taken: string | null;
  percentage: number | null;
  is_any_submitted: boolean;
  status: number;
  warning_count: number;
  score: string;
  result_status: number;
  candidate_id: number;
  assessment_id: number;
}

export function CandidateDetailsDialog({
  candidate
}: {
  candidate: Candidate;
}) {
  const [open, setOpen] = useState(false);

  const getResultStatusLabel = (status: number) => {
    switch (status) {
      case 1:
        return {
          label: 'Passed',
          variant: 'default' as const,
          icon: CheckCircle
        };
      case 2:
        return {
          label: 'Failed',
          variant: 'destructive' as const,
          icon: XCircle
        };
      case 3:
        return {
          label: 'Completed',
          variant: 'default' as const,
          icon: CheckCircle
        };
      case 4:
        return {
          label: 'In Progress',
          variant: 'secondary' as const,
          icon: Clock
        };
      case 5:
        return {
          label: 'Not Started',
          variant: 'outline' as const,
          icon: Clock
        };
      default:
        return {
          label: 'Unknown',
          variant: 'outline' as const,
          icon: Clock
        };
    }
  };

  const {
    label,
    variant,
    icon: StatusIcon
  } = getResultStatusLabel(mockCandidateDetails.result_status);

  const getInitials = (name: string) => {
    return name
      .split('@')[0]
      .split('.')
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant='link'
          className='text-accent-foreground cursor-pointer hover:no-underline'
        >
          <span className='max-w-[200px] truncate'>{candidate.username}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[60vw]'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <Users className='h-4 w-4' />
            Candidate Details
          </DialogTitle>
        </DialogHeader>

        {/* Candidate Header */}
        <div className='flex items-start gap-4 pb-6'>
          <Avatar className='h-12 w-12'>
            <AvatarImage
              src={mockCandidateDetails.profile_image || '/placeholder.svg'}
              alt={mockCandidateDetails.username}
            />
            <AvatarFallback>
              {getInitials(mockCandidateDetails.username)}
            </AvatarFallback>
          </Avatar>
          <div className='min-w-0 flex-1'>
            <h3 className='text-lg font-semibold'>
              {mockCandidateDetails.username}
            </h3>
            <p className='text-muted-foreground text-sm'>
              {mockCandidateDetails.email}
            </p>
            <div className='mt-2 flex items-center gap-2'>
              <Badge variant={variant} className='text-xs'>
                <StatusIcon className='mr-1 h-3 w-3' />
                {label}
              </Badge>
              <span className='text-muted-foreground text-xs'>
                {mockCandidateDetails.percentage}% •{' '}
                {mockCandidateDetails.score}
              </span>
            </div>
          </div>
        </div>

        <Tabs defaultValue='assessment' className='flex-1 overflow-hidden'>
          <TabsList className='grid w-full grid-cols-3'>
            <TabsTrigger value='assessment'>Assessment</TabsTrigger>
            <TabsTrigger value='report'>Report</TabsTrigger>
            <TabsTrigger value='screenshots'>Screenshots</TabsTrigger>
          </TabsList>

          <TabsContent
            value='assessment'
            className='mt-6 flex-1 space-y-6 overflow-y-auto'
          >
            <div className='grid grid-cols-2 gap-8'>
              {/* Performance */}
              <div className='space-y-4'>
                <h4 className='text-sm font-medium'>Performance</h4>
                <div className='space-y-3'>
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>Score</span>
                    <span className='font-medium'>
                      {mockCandidateDetails.score}
                    </span>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>Percentage</span>
                    <span className='font-medium'>
                      {mockCandidateDetails.percentage}%
                    </span>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>
                      Total Questions
                    </span>
                    <span className='font-medium'>
                      {mockCandidateDetails.total_questions}
                    </span>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>Attempted</span>
                    <span className='font-medium'>
                      {mockCandidateDetails.attempted_questions}
                    </span>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>Not Attempted</span>
                    <span className='font-medium'>
                      {mockCandidateDetails.not_attempted_questions}
                    </span>
                  </div>
                </div>
              </div>

              {/* Timeline & Security */}
              <div className='space-y-4'>
                <h4 className='text-sm font-medium'>Timeline</h4>
                <div className='space-y-3'>
                  <div className='space-y-1'>
                    <div className='text-muted-foreground text-xs'>
                      Start Time
                    </div>
                    <div className='text-sm font-medium'>
                      {mockCandidateDetails.candidate_start_time
                        ? new Date(
                            mockCandidateDetails.candidate_start_time
                          ).toLocaleString()
                        : 'Not started'}
                    </div>
                  </div>
                  <div className='space-y-1'>
                    <div className='text-muted-foreground text-xs'>
                      End Time
                    </div>
                    <div className='text-sm font-medium'>
                      {mockCandidateDetails.candidate_end_time
                        ? new Date(
                            mockCandidateDetails.candidate_end_time
                          ).toLocaleString()
                        : 'Not completed'}
                    </div>
                  </div>
                  <Separator />
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>Warnings</span>
                    <div className='flex items-center gap-1'>
                      {mockCandidateDetails.warning_count > 0 && (
                        <AlertTriangle className='h-3 w-3 text-yellow-500' />
                      )}
                      <span className='font-medium'>
                        {mockCandidateDetails.warning_count}
                      </span>
                    </div>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>Proctored</span>
                    <Badge
                      variant={
                        mockCandidateDetails.is_proctored
                          ? 'default'
                          : 'outline'
                      }
                      className='text-xs'
                    >
                      {mockCandidateDetails.is_proctored ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>Joined</span>
                    <span className='font-medium'>
                      {new Date(
                        mockCandidateDetails.date_joined
                      ).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value='report' className='mt-6'>
            <div className='flex flex-col items-center justify-center py-12 text-center'>
              <FileText className='text-muted-foreground mb-4 h-12 w-12' />
              <h3 className='mb-2 font-medium'>Detailed Report</h3>
              <p className='text-muted-foreground mb-4 max-w-sm text-sm'>
                Comprehensive assessment report with question-wise analysis and
                performance insights.
              </p>
              <Button variant='outline' size='sm' disabled>
                Generate Report
              </Button>
            </div>
          </TabsContent>

          <TabsContent value='screenshots' className='mt-6'>
            <div className='flex flex-col items-center justify-center py-12 text-center'>
              <Camera className='text-muted-foreground mb-4 h-12 w-12' />
              <h3 className='mb-2 font-medium'>Proctoring Screenshots</h3>
              <p className='text-muted-foreground mb-4 max-w-sm text-sm'>
                Screenshots captured during the assessment for proctoring
                purposes.
              </p>
              <Button variant='outline' size='sm' disabled>
                View Screenshots
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
