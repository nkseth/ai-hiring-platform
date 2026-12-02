'use client';

import type React from 'react';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Building,
  Calendar,
  Mail,
  Tag,
  StarIcon as Industry,
  User,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { getVerificationRequestById } from '@/lib/actions/admin/verification-request';
import { toast } from 'sonner';

interface VerificationRequest {
  id: number;
  organizationId: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW';
  submittedAt: string;
  reviewedAt: string | null;
  reviewedBy: number | null;
  organization: {
    id: number;
    name: string;
    email: string;
    category: 'STARTUP' | 'SME' | 'ENTERPRISE' | 'NON_PROFIT';
    industry: string;
  };
}

interface VerificationDetailsDialogProps {
  verificationRequest: VerificationRequest;
  children: React.ReactNode;
}

export function VerificationDetailsDialog({
  verificationRequest,
  children
}: VerificationDetailsDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState<any>(null);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'default';
      case 'REJECTED':
        return 'destructive';
      case 'PENDING':
        return 'secondary';
      case 'UNDER_REVIEW':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return CheckCircle;
      case 'REJECTED':
        return XCircle;
      case 'PENDING':
      case 'UNDER_REVIEW':
        return Clock;
      default:
        return Clock;
    }
  };

  const fetchDetails = async () => {
    if (!open) return;

    setLoading(true);
    try {
      const data = await getVerificationRequestById(verificationRequest.id);
      setDetails(data);
    } catch (error) {
      console.error('Error fetching verification request details:', error);
      toast.error('Failed to load verification request details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [open]);

  const StatusIcon = getStatusIcon(verificationRequest.status);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[60vw]'>
        <DialogHeader className='pb-6'>
          <DialogTitle className='text-2xl font-bold'>
            Verification Request Details
          </DialogTitle>
          <DialogDescription className='flex flex-wrap items-center gap-4 text-base'>
            <span className='flex items-center gap-2'>
              <Building className='h-4 w-4' />
              {verificationRequest.organization.name}
            </span>
            <Badge
              variant={getStatusVariant(verificationRequest.status)}
              className='flex items-center gap-1'
            >
              <StatusIcon className='h-3 w-3' />
              {verificationRequest.status.toLowerCase().replace('_', ' ')}
            </Badge>
          </DialogDescription>
        </DialogHeader>

        <div className='max-h-[70vh] space-y-8 overflow-y-auto'>
          {loading ? (
            <div className='flex items-center justify-center py-8'>
              <div className='text-muted-foreground'>Loading details...</div>
            </div>
          ) : (
            <>
              {/* Organization Information */}
              <div className='space-y-6'>
                <h3 className='flex items-center gap-2 text-lg font-semibold'>
                  <Building className='h-5 w-5' />
                  Organization Information
                </h3>
                <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                  <div className='space-y-3'>
                    <h4 className='text-muted-foreground font-medium'>
                      Organization Name
                    </h4>
                    <div className='text-lg font-semibold'>
                      {verificationRequest.organization.name}
                    </div>
                  </div>
                  <div className='space-y-3'>
                    <h4 className='text-muted-foreground font-medium'>Email</h4>
                    <div className='flex items-center gap-2'>
                      <Mail className='h-4 w-4' />
                      <span>{verificationRequest.organization.email}</span>
                    </div>
                  </div>
                  <div className='space-y-3'>
                    <h4 className='text-muted-foreground font-medium'>
                      Category
                    </h4>
                    <Badge variant='outline' className='w-fit capitalize'>
                      <Tag className='mr-1 h-3 w-3' />
                      {verificationRequest.organization.category
                        .toLowerCase()
                        .replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className='space-y-3'>
                    <h4 className='text-muted-foreground font-medium'>
                      Industry
                    </h4>
                    <div className='flex items-center gap-2'>
                      <Industry className='h-4 w-4' />
                      <span>{verificationRequest.organization.industry}</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Request Timeline */}
              <div className='space-y-6'>
                <h3 className='flex items-center gap-2 text-lg font-semibold'>
                  <Calendar className='h-5 w-5' />
                  Request Timeline
                </h3>
                <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                  <div className='space-y-3'>
                    <h4 className='text-muted-foreground font-medium'>
                      Submitted At
                    </h4>
                    <div className='text-lg font-semibold'>
                      {formatDate(verificationRequest.submittedAt)}
                    </div>
                    <div className='text-muted-foreground text-sm'>
                      {new Date(
                        verificationRequest.submittedAt
                      ).toLocaleString()}
                    </div>
                  </div>
                  {verificationRequest.reviewedAt && (
                    <div className='space-y-3'>
                      <h4 className='text-muted-foreground font-medium'>
                        Reviewed At
                      </h4>
                      <div className='text-lg font-semibold'>
                        {formatDate(verificationRequest.reviewedAt)}
                      </div>
                      <div className='text-muted-foreground text-sm'>
                        {new Date(
                          verificationRequest.reviewedAt
                        ).toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Current Status */}
              <div className='space-y-4'>
                <h3 className='text-lg font-semibold'>Current Status</h3>
                <div className='bg-muted/30 rounded-lg p-6'>
                  <div className='flex items-center justify-between'>
                    <Badge
                      variant={getStatusVariant(verificationRequest.status)}
                      className='flex items-center gap-2 px-4 py-2 text-base'
                    >
                      <StatusIcon className='h-4 w-4' />
                      {verificationRequest.status
                        .toLowerCase()
                        .replace('_', ' ')}
                    </Badge>
                    {verificationRequest.reviewedBy && (
                      <div className='text-muted-foreground flex items-center gap-2 text-sm'>
                        <User className='h-4 w-4' />
                        Reviewed by ID: {verificationRequest.reviewedBy}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Additional Details */}
              {details && (
                <>
                  <Separator />
                  <div className='space-y-4'>
                    <h3 className='text-lg font-semibold'>
                      Additional Information
                    </h3>
                    <div className='bg-muted/30 rounded-lg p-6'>
                      <pre className='text-sm whitespace-pre-wrap'>
                        {JSON.stringify(details, null, 2)}
                      </pre>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
