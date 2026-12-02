'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { 
  CheckCircle2, 
  XCircle, 
  ChevronDown, 
  FileText,
  Clock,
  ThumbsUp,
  ThumbsDown,
  Archive
} from 'lucide-react';
import { StageType, type Job } from '@/types/job';
import { cn } from '@/lib/utils';
import { CloseJobDialog } from '../close-job-dialog';

function stageIcon(stage: StageType) {
  switch (stage) {
    case StageType.DRAFT:
      return { 
        Icon: FileText, 
        color: 'text-yellow-600', 
        label: 'Draft' 
      };
    case StageType.REQUEST_DRAFT:
      return { 
        Icon: FileText, 
        color: 'text-yellow-500', 
        label: 'Approval Draft' 
      };
    case StageType.REQUEST_PENDING:
      return { 
        Icon: Clock, 
        color: 'text-blue-600', 
        label: 'Awaiting Approval' 
      };
    case StageType.REQUEST_APPROVED:
      return { 
        Icon: ThumbsUp, 
        color: 'text-green-500', 
        label: 'Approved' 
      };
    case StageType.REQUEST_REJECTED:
      return { 
        Icon: ThumbsDown, 
        color: 'text-red-500', 
        label: 'Rejected' 
      };
    case StageType.PUBLISHED:
      return {
        Icon: CheckCircle2,
        color: 'text-green-600',
        label: 'Published'
      };
    case StageType.CLOSED:
      return { 
        Icon: XCircle, 
        color: 'text-red-600', 
        label: 'Closed' 
      };
    case StageType.ARCHIVED:
      return { 
        Icon: Archive, 
        color: 'text-gray-600', 
        label: 'Archived' 
      };
    default:
      return {
        Icon: FileText,
        color: 'text-muted-foreground',
        label: String(stage)
      };
  }
}

export function StatusCell({ job }: { job: Job }) {
  const isClosed =
    job.stage === StageType.CLOSED || job.stage === StageType.ARCHIVED;
  const isPublished = job.stage === StageType.PUBLISHED;

  // Local UI state
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [lockedAfterClose, setLockedAfterClose] = useState(false);

  // If job is already closed/archived, render a static badge (no popover) to prevent changes
  if (isClosed || lockedAfterClose) {
    const { Icon, label } = stageIcon(StageType.CLOSED);
    return (
      <Badge variant='secondary' className='flex items-center gap-1 capitalize'>
        <Icon className='h-3 w-3 text-red-600' />
        {label}
      </Badge>
    );
  }

  // If job is not published, show static badge (no status change allowed)
  if (!isPublished) {
    const { Icon, color, label } = stageIcon(job.stage);
    return (
      <Badge variant='secondary' className='flex items-center gap-1 capitalize'>
        <Icon className={cn('h-3 w-3', color)} />
        {label}
      </Badge>
    );
  }

  const { Icon, color, label } = stageIcon(job.stage);

  function handleCloseClick() {
    setPopoverOpen(false);
    setCloseDialogOpen(true);
  }

  return (
    <>
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <span
            role='button'
            tabIndex={0}
            className='inline-flex'
          >
            <Badge
              variant='secondary'
              className={cn(
                'hover:bg-muted flex cursor-pointer items-center gap-1 capitalize transition-colors'
              )}
            >
              <Icon className={cn('h-3 w-3', color)} />
              <span className='truncate'>{label}</span>
              <ChevronDown className='h-3 w-3 flex-shrink-0' />
            </Badge>
          </span>
        </PopoverTrigger>
        <PopoverContent className='w-40 p-1' align='start'>
          <div className='space-y-1'>
            <Button
              variant='ghost'
              size='sm'
              className='h-8 w-full justify-start '
              onClick={handleCloseClick}
            >
              <XCircle className='h-4 w-4 mr-2 text-destructive' />
              <span className='flex-1 text-left'>Close Job</span>
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <CloseJobDialog
        isOpen={closeDialogOpen}
        onClose={() => setCloseDialogOpen(false)}
        jobId={job.id}
        jobTitle={job.title}
        onSuccess={() => {
          setLockedAfterClose(true);
          setPopoverOpen(false);
        }}
      />
    </>
  );
}
