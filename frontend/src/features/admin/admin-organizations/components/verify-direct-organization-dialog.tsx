'use client';

import { useState, useTransition } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { verifyDirectOrganization } from '@/lib/actions/admin/admin-organization';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

interface VerifyOrganizationDialogProps {
  organizationId: number;
  organizationName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VerifyOrganizationDialog({
  organizationId,
  organizationName,
  open,
  onOpenChange
}: VerifyOrganizationDialogProps) {
  const [notes, setNotes] = useState('');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleVerify = async () => {
    startTransition(async () => {
      try {
        const result = await verifyDirectOrganization(organizationId, {
          notes: notes.trim() || undefined
        });
        console.log(result);
        if (result.success) {
          toast.success('Organization verified successfully');
          router.refresh();
          onOpenChange(false);
          setNotes(''); // Reset notes
        } else {
          toast.error(result.error || 'Failed to verify organization');
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : 'An error occurred while verifying the organization'
        );
      }
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Verify Organization</AlertDialogTitle>
          <AlertDialogDescription>
            You are about to verify &quot;{organizationName}&quot;. This will
            mark the organization as verified in the system.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className='space-y-2'>
          <Label htmlFor='verification-notes'>
            Notes{' '}
            <span className='text-muted-foreground text-xs'>(optional)</span>
          </Label>
          <Textarea
            id='verification-notes'
            placeholder='e.g., Verified based on offline documentation review'
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isPending}
            rows={3}
            className='resize-none'
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleVerify();
            }}
            disabled={isPending}
          >
            {isPending ? 'Verifying...' : 'Verify Organization'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
