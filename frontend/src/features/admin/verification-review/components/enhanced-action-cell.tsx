'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Eye, Shield, CheckCircle, XCircle } from 'lucide-react';
import { StepperVerificationDialog } from './stepper-verification-dialog';
import { VerificationReviewDialog } from './verification-review-dialog';

interface VerificationRequest {
  id: number;
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'RESUBMITTED';
  organization: {
    id: number;
    name: string;
    email: string;
    category: 'STARTUP' | 'SME' | 'ENTERPRISE' | 'NON_PROFIT';
    industry: string;
    verified?: boolean;
  };
}

interface EnhancedActionCellProps {
  verificationRequest: VerificationRequest;
}

export function EnhancedActionCell({ verificationRequest }: EnhancedActionCellProps) {
  const [stepperDialogOpen, setStepperDialogOpen] = useState(false);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);

  const isApproved = verificationRequest.status === 'APPROVED';
  const isPending = verificationRequest.status === 'PENDING' || verificationRequest.status === 'UNDER_REVIEW';

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setReviewDialogOpen(true)}>
            <Eye className="mr-2 h-4 w-4" />
            View Details
          </DropdownMenuItem>
          
          {isPending && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => setStepperDialogOpen(true)}
                className="text-primary focus:text-primary"
              >
                <Shield className="mr-2 h-4 w-4" />
                Review & Approve
              </DropdownMenuItem>
            </>
          )}

          {isApproved && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => setReviewDialogOpen(true)}
                className="text-emerald-600 focus:text-emerald-600"
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                View Approved
              </DropdownMenuItem>
            </>
          )}

          {verificationRequest.status === 'REJECTED' && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => setReviewDialogOpen(true)}
                className="text-rose-600 focus:text-rose-600"
              >
                <XCircle className="mr-2 h-4 w-4" />
                View Rejection
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Stepper Dialog for Review & Approval */}
      <StepperVerificationDialog
        open={stepperDialogOpen}
        onOpenChange={setStepperDialogOpen}
        requestId={verificationRequest.id}
      />

      {/* Original Review Dialog for View Details */}
      <VerificationReviewDialog
        open={reviewDialogOpen}
        onOpenChange={setReviewDialogOpen}
        requestId={verificationRequest.id}
      />
    </>
  );
}
