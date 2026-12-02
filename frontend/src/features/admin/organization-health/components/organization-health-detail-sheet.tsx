'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { getOrganizationHealth } from '@/lib/actions/admin/organization-health';

interface OrganizationHealthDetailSheetProps {
  organizationId: number;
  organizationName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OrganizationHealthDetailSheet({
  organizationId,
  organizationName,
  open,
  onOpenChange
}: OrganizationHealthDetailSheetProps) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<any>(null);

  useEffect(() => {
    if (!open) return;

    const fetchDetail = async () => {
      setLoading(true);
      try {
        const data = await getOrganizationHealth(organizationId);
        if (!data) {
          toast.error('Failed to load organization health details');
          return;
        }
        setDetail(data);
      } catch {
        toast.error('Failed to load organization health details');
      } finally {
        setLoading(false);
      }
    };

    void fetchDetail();
  }, [open, organizationId]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='overflow-y-auto sm:max-w-xl'>
        <SheetHeader>
          <SheetTitle>{organizationName}</SheetTitle>
          <SheetDescription>Organization health snapshot</SheetDescription>
        </SheetHeader>

        {loading ? (
          <div className='mt-6 space-y-3'>
            <Skeleton className='h-8 w-full' />
            <Skeleton className='h-8 w-full' />
            <Skeleton className='h-24 w-full' />
          </div>
        ) : detail ? (
          <div className='mt-6 space-y-6'>
            <div className='text-muted-foreground text-sm'>
              {detail.organization?.email} • {detail.organization?.domain || 'No domain'}
            </div>

            <div className='grid gap-4 md:grid-cols-2'>
              <div>
                <div className='text-2xl font-bold'>{detail.summary?.memberCount ?? 0}</div>
                <div className='text-muted-foreground text-xs'>Members</div>
              </div>
              <div>
                <div className='text-2xl font-bold'>{detail.summary?.jobCount ?? 0}</div>
                <div className='text-muted-foreground text-xs'>Jobs</div>
              </div>
              <div>
                <div className='text-2xl font-bold'>{detail.summary?.candidateCount ?? 0}</div>
                <div className='text-muted-foreground text-xs'>Candidates</div>
              </div>
              <div>
                <div className='text-2xl font-bold'>{detail.summary?.totalRemainingCredits ?? 0}</div>
                <div className='text-muted-foreground text-xs'>Remaining Credits</div>
              </div>
            </div>

            {detail.credits?.length > 0 && (
              <div>
                <h4 className='mb-2 text-sm font-semibold'>Credits by Service</h4>
                <div className='space-y-2'>
                  {detail.credits.map((credit: any) => (
                    <div key={credit.serviceType} className='rounded-lg border p-3'>
                      <div className='text-sm font-medium'>{credit.serviceType}</div>
                      <div className='text-muted-foreground text-xs'>
                        Remaining: {credit.remaining} | Consumed: {credit.consumedCredits}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detail.recentFailures?.length > 0 && (
              <div>
                <h4 className='mb-2 text-sm font-semibold text-destructive'>Recent Failures (7d)</h4>
                <div className='space-y-2'>
                  {detail.recentFailures.map((failure: any) => (
                    <div key={failure.id} className='rounded-lg border border-destructive/30 p-3'>
                      <div className='text-sm font-medium'>
                        {failure.action}
                        {failure.entityType ? ` (${failure.entityType} #${failure.entityId})` : ''}
                      </div>
                      <div className='text-destructive text-xs'>{failure.errorMessage}</div>
                      <div className='text-muted-foreground text-xs'>
                        {new Date(failure.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detail.recentFailures?.length === 0 && (
              <Badge variant='success'>No recent failures</Badge>
            )}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
