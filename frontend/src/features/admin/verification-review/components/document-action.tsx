'use client';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ChevronDown, Loader2, Check, X, Clock, FileX2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type DocumentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface DocumentInfo {
  id: number;
  documentName: string;
  status: DocumentStatus;
  attachmentName?: string;
  createdAt?: string | Date;
}

interface DocumentStatusPopoverProps {
  document: DocumentInfo;
  onStatusChange: (
    status: 'APPROVED' | 'REJECTED',
    rejectionReason?: string
  ) => Promise<void>;
  triggerClassName?: string;
  contentClassName?: string;
  successMessage?: (status: DocumentStatus) => string;
  errorMessage?: string;
}

export function DocumentStatusPopover({
  document,
  onStatusChange,
  triggerClassName,
  contentClassName,
  successMessage,
  errorMessage = 'Failed to update document status'
}: DocumentStatusPopoverProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  // Only allow changes if status is PENDING
  const canChange = document.status === 'PENDING';

  const handleStatusSelect = async (status: 'APPROVED' | 'REJECTED') => {
    setIsDropdownOpen(false); // Close dropdown immediately
    if (status === 'APPROVED') {
      await handleApprove();
    } else {
      setIsDialogOpen(true);
    }
  };

  const handleApprove = async () => {
    if (isLoading) return;
    try {
      setIsLoading(true);
      await onStatusChange('APPROVED');
      if (successMessage) {
        toast.success(successMessage('APPROVED'));
      } else {
        toast.success('Document approved successfully');
      }
    } catch (error: any) {
      toast.error(error.message || errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim() || isLoading) return;
    try {
      setIsLoading(true);
      await onStatusChange('REJECTED', rejectionReason);
      if (successMessage) {
        toast.success(successMessage('REJECTED'));
      } else {
        toast.success('Document rejected');
      }
      setRejectionReason('');
      setIsDialogOpen(false);
    } catch (error: any) {
      toast.error(error.message || errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: DocumentStatus, showChevron: boolean) => {
    const baseClasses = 'flex items-center gap-1 transition-colors';
    switch (status) {
      case 'APPROVED':
        return (
          <Badge
            className={cn(
              'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400',
              baseClasses,
              triggerClassName,
              { 'cursor-pointer': showChevron }
            )}
          >
            <Check className='h-3 w-3' />
            Approved
            {showChevron && <ChevronDown className='ml-1 h-3 w-3' />}
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge
            className={cn(
              'bg-rose-100 text-rose-700 hover:bg-rose-100 dark:bg-rose-900/20 dark:text-rose-400',
              baseClasses,
              triggerClassName,
              { 'cursor-pointer': showChevron }
            )}
          >
            <FileX2 className='h-3 w-3' />
            Rejected
            {showChevron && <ChevronDown className='ml-1 h-3 w-3' />}
          </Badge>
        );
      default:
        return (
          <Badge
            className={cn(
              'bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/20 dark:text-amber-400',
              baseClasses,
              triggerClassName,
              { 'cursor-pointer': showChevron }
            )}
          >
            {isLoading && <Loader2 className='h-3 w-3 animate-spin' />}
            {!isLoading && <Clock className='h-3 w-3' />}
            Pending
            {showChevron && !isLoading && (
              <ChevronDown className='ml-1 h-3 w-3' />
            )}
          </Badge>
        );
    }
  };

  // If document is not pending, just show the status badge without dropdown
  if (!canChange) {
    return getStatusBadge(document.status, false);
  }

  return (
    <>
      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild disabled={isLoading}>
          {getStatusBadge(document.status, true)}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className={cn('w-40 p-1', contentClassName)}
          align='start'
        >
          <DropdownMenuItem
            onSelect={() => handleStatusSelect('APPROVED')}
            className='flex items-center'
            disabled={isLoading}
          >
            <Check className='mr-2 h-4 w-4 text-emerald-500' />
            Approve
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => handleStatusSelect('REJECTED')}
            className='flex items-center'
            disabled={isLoading}
          >
            <X className='mr-2 h-4 w-4 text-red-500' />
            Reject
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Rejection Reason Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <X className='h-5 w-5 text-rose-600 dark:text-rose-400' />
              Reject Document
            </DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting &quot;
              {document.documentName}&quot;
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-4'>
            {(document.attachmentName || document.createdAt) && (
              <div className='bg-muted/50 rounded-lg border p-3'>
                {document.attachmentName && (
                  <p className='text-sm font-medium'>
                    {document.attachmentName}
                  </p>
                )}
                {document.createdAt && (
                  <p className='text-muted-foreground text-xs'>
                    Uploaded: {new Date(document.createdAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}
            <div className='space-y-2'>
              <Label htmlFor='rejection-reason'>
                Rejection Reason <span className='text-red-500'>*</span>
              </Label>
              <Textarea
                id='rejection-reason'
                placeholder='Please provide a reason for rejecting this document...'
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                disabled={isLoading}
                autoFocus
              />
              {!rejectionReason.trim() && (
                <p className='text-xs text-rose-500 dark:text-rose-400'>
                  Rejection reason is required
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              onClick={() => {
                setRejectionReason('');
                setIsDialogOpen(false);
              }}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReject}
              disabled={isLoading || !rejectionReason.trim()}
              variant='destructive'
            >
              {isLoading ? (
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              ) : (
                <X className='mr-2 h-4 w-4' />
              )}
              Reject Document
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
