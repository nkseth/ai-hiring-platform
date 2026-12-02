'use client';

import { memo, useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { encryptJobId } from '@/lib/id-encoder';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';

import type { Job } from '@/types/job';
import { StageType } from '@/types/job';

interface CopyJobLinkCellProps {
  job: Job;
}

function CopyJobLinkCellComponent({ job }: CopyJobLinkCellProps) {
  const [isCopied, setIsCopied] = useState(false);

  // Only enable copy button when job is published
  const isPublished = job.stage === StageType.PUBLISHED;

  const handleCopyLink = useCallback(async () => {
    // Don't allow copying if not published
    if (!isPublished) {
      toast.error('Job must be published before copying the link');
      return;
    }

    try {
      // Use client-side URL or public environment variable
      const baseUrl = process.env.NEXT_PUBLIC_WEBSITE_URL || window.location.origin;

      // Create encrypted job ID token
      const encryptedJobId = encryptJobId(job.id);

      // Generate the job application link with encrypted job ID
      const applicationLink = `${baseUrl}/apply/${encryptedJobId}`;

      // Copy to clipboard
      await navigator.clipboard.writeText(applicationLink);

      setIsCopied(true);
      toast.success('Job application link copied to clipboard!');

      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    } catch (error) {
      toast.error('Failed to copy link. Please try again.');
    }
  }, [job.id, isPublished]);

  return (
    <div className="flex items-center">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyLink}
            disabled={!isPublished}
            className="h-8 w-8 p-0 hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            title={isPublished ? "Copy job application link" : "Job must be published to copy link"}
          >
            {isCopied ? (
              <Check className="h-4 w-4 text-green-600" />
            ) : (
              <Copy className={`h-4 w-4 ${isPublished ? 'text-muted-foreground' : 'text-muted-foreground/50'}`} />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {isPublished
            ? "Copy job application link"
            : "Job must be published to copy link"}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

export const CopyJobLinkCell = memo(CopyJobLinkCellComponent);