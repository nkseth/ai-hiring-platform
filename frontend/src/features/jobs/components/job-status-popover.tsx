'use client';

import { Badge } from '@/components/ui/badge';
import { XCircle, CheckCircle2, FileText } from 'lucide-react';
import type { Job } from '@/types/job';
import { StageType } from '@/types/job';
import { OptionPopover } from '@/components/option-popover';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/components/providers/i18n-provider';

interface JobStatusPopoverProps {
  job: Job;
  onCloseJob: (jobId: number, jobTitle: string) => Promise<void> | void;
  onPublishJob?: (jobId: number, jobTitle: string) => Promise<void> | void; // optional
}

export function JobStatusPopover({
  job,
  onCloseJob,
  onPublishJob
}: JobStatusPopoverProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const isClosed =
    job.stage === StageType.CLOSED || job.stage === StageType.ARCHIVED;
  if (isClosed) {
    return (
      <Badge variant='secondary' className='flex items-center gap-1 capitalize'>
        <XCircle className='h-3 w-3 text-red-600' />
        {t('jobs.closed').toLowerCase()}
      </Badge>
    );
  }

  // Always include the current status in options (selected/disabled) to ensure the popover trigger renders correctly.
  // Offer relevant transitions from any non-closed state: Draft -> Publish/Close, Published -> Publish(selected)/Close.
  const options: any[] = [
    {
      label: t('jobs.published'),
      value: StageType.PUBLISHED,
      icon: CheckCircle2,
      color: 'text-green-600'
    },
    {
      label: t('jobs.closed'),
      value: StageType.CLOSED,
      icon: XCircle,
      color: 'text-red-600'
    },
    ...(job.stage === StageType.DRAFT
      ? [
          {
            label: t('jobs.draft'),
            value: StageType.DRAFT,
            icon: FileText,
            color: 'text-yellow-600'
          } as any
        ]
      : [])
  ];

  const currentValue = job.stage;

  const handleValueChange = async (value: string) => {
    if (value === StageType.CLOSED) {
      // Defer the mutation: open the close dialog via parent callback, no toast/refresh here.
      await Promise.resolve(onCloseJob(job.id, job.title));
    } else if (value === StageType.PUBLISHED && onPublishJob) {
      await Promise.resolve(onPublishJob(job.id, job.title));
      toast.success(t('jobs.jobPublished').replace('{jobTitle}', job.title));
      router.refresh();
    }
    // No action on Draft selection (selected/disabled)
  };

  return (
    <OptionPopover
      currentValue={currentValue}
      options={options}
      onValueChange={handleValueChange}
      triggerClassName='capitalize'
      successMessage={(val) =>
        val === StageType.PUBLISHED ? t('jobs.jobPublished').replace('{jobTitle}', job.title) : ''
      }
    />
  );
}
