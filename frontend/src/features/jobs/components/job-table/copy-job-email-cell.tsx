'use client';

import { memo, useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import type { Job } from '@/types/job';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';

interface CopyJobEmailCellProps {
  job: Job;
}

function CopyJobEmailCellComponent({ job }: CopyJobEmailCellProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = useCallback(async () => {
    if (!job.jobEmail) {
      toast.error('No email available for this job');
      return;
    }

    try {
      await navigator.clipboard.writeText(job.jobEmail);
      setCopied(true);
      toast.success('Job email copied to clipboard');

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      toast.error('Failed to copy email');
      console.error('Failed to copy email:', error);
    }
  }, [job.jobEmail]);

  if (!job.jobEmail) {
    return <span className="text-muted-foreground text-xs">No email</span>;
  }

  return (
    <div className="flex items-center gap-2 max-w-[200px]">
      <span className="text-sm truncate" title={job.jobEmail}>
        {job.jobEmail}
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyEmail}
            className="h-8 w-8 p-0 shrink-0"
            aria-label="Copy job email"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-600" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">{copied ? 'Copied!' : 'Copy job email'}</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

export const CopyJobEmailCell = memo(CopyJobEmailCellComponent);
