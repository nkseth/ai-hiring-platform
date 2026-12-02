'use client';

import { JobDetailsDialog } from '@/features/candidates/components/jobs-detail-dialog';

interface JobPageActionsProps {
  job: any;
  jobId: string;
}

export function JobPageActions({ job }: JobPageActionsProps) {
  return (
    <div className='flex items-center gap-2'>
      <JobDetailsDialog job={job} />
    </div>
  );
}
